"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertCircle,
  Bath,
  CheckCircle2,
  Loader2,
  Smartphone,
  Zap,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { Database } from "@/types/database.types";
import { getMachineStatus } from "@/lib/machine-utils";
import { Info } from "lucide-react";

type MachineWithOwner = Database["public"]["Tables"]["machines"]["Row"] & {
  profiles: { full_name: string | null } | null;
};

export default function MachinePage() {
  const params = useParams();
  const router = useRouter();
  const machineId = params.id as string;
  const [machine, setMachine] = useState<MachineWithOwner | null>(null);
  const [profile, setProfile] = useState<
    Database["public"]["Tables"]["profiles"]["Row"] | null
  >(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [serviceType, setServiceType] = useState<"self_serve" | "done_for_you">(
    "self_serve",
  );
  const supabase = createClient();
  const { toast } = useToast();

  const fetchData = useCallback(async () => {
    // 1. Fetch Machine
    const { data: machineData } = await supabase
      .from("machines")
      .select(`*, profiles:owner_id (full_name)`)
      .eq("id", machineId)
      .single();

    if (machineData) {
      setMachine(machineData as unknown as MachineWithOwner);
    }

    // 2. Fetch Profile if logged in
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      setProfile(profileData);
    }

    setIsLoading(false);
  }, [machineId, supabase]);

  useEffect(() => {
    if (machineId) fetchData();
  }, [fetchData, machineId]);

  const handleCheckout = async (mode: "direct" | "stored") => {
    setIsProcessing(true);
    try {
      // Option 1: Use Stored Credit
      if (mode === "stored") {
        const response = await fetch("/api/machine/activate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ machine_id: machineId }),
        });
        const data = await response.json();
        if (data.success) {
          toast({
            title: "Activation Successful",
            description: "Your machine is starting up!",
          });
          router.push(`/success?machine_id=${machineId}`);
        } else {
          throw new Error(data.error || "Failed to activate");
        }
        return;
      }

      // Option 2: Stripe Checkout
      const response = await fetch("/api/checkout/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          machine_id: machineId,
          service_type: serviceType,
          customer_email: profile?.email || "",
          buy_credits_only: false, // Standard for now
        }),
      });

      const data = await response.json();
      if (data.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        throw new Error(data.error || "Failed to create checkout session");
      }
    } catch (error: unknown) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Unknown error",
      });
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-10 h-10 animate-spin text-teal-600" />
      </div>
    );
  }

  if (!machine) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6">
        <AlertCircle className="w-16 h-16 text-slate-300 mb-4" />
        <h1 className="text-2xl font-bold text-slate-900">Machine Not Found</h1>
        <p className="text-slate-500 max-w-sm text-center mt-2">
          Link might be broken or unit is decommissioned.
        </p>
      </div>
    );
  }

  const heartbeatStatus = getMachineStatus(machine.last_sync, machine.status);
  const isOnline = heartbeatStatus === "online";

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <div className="fixed top-4 right-4 z-50">
        <Link href="/login">
          <Button variant="outline" size="sm" className="bg-white/20 backdrop-blur-md border-white/30 text-white hover:bg-white/30 rounded-full font-bold px-4">
            <Users className="w-4 h-4 mr-2" />
            Staff Login
          </Button>
        </Link>
      </div>

      <div className="bg-slate-900 h-48 flex items-center justify-center relative overflow-hidden text-center">
        <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/10 blur-[80px] rounded-full" />
        <div className="relative">
          <div className="w-14 h-14 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <Bath className="text-white w-6 h-6" />
          </div>
          <h1 className="text-white text-xl font-bold tracking-tight">
            {machine.name}
          </h1>
        </div>
      </div>

      <div className="container max-w-lg mx-auto px-4 mt-20">
        {/* Credits Card (Floating) */}
        {/* {profile && (
                    <div className="mb-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
                        <div className="bg-teal-600 rounded-[1.5rem] p-4 flex items-center justify-between text-white shadow-lg shadow-teal-600/20">
                            <div className="flex items-center gap-3">
                                <div className="bg-white/20 p-2 rounded-lg">
                                    <Sparkles className="w-5 h-5" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold uppercase opacity-80 leading-none">Stored Credits</p>
                                    <p className="text-lg font-black">{profile.credits_available || 0} WASHES</p>
                                </div>
                            </div>
                            {(profile.credits_available || 0) > 0 && (
                                <Button
                                    size="sm"
                                    disabled={isProcessing || machine.status === 'offline'}
                                    onClick={() => handleCheckout("stored")}
                                    className="bg-white text-teal-600 font-bold hover:bg-slate-50"
                                >
                                    Activate Now
                                </Button>
                            )}
                        </div>
                    </div>
                )} */}

        <Card className="rounded-[2.5rem] border-none shadow-xl overflow-hidden">
          <CardHeader className="text-center pt-8 bg-white border-b border-slate-50">
            <div className="flex justify-center mb-4">
              {isOnline ? (
                <Badge className="bg-green-100 text-green-700 hover:bg-green-100 rounded-full px-4 py-1 text-[10px] font-black uppercase tracking-widest">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-2 animate-pulse" />
                  System Online
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="text-red-500 border-red-200 bg-red-50 rounded-full px-4 py-1 text-[10px] font-black uppercase tracking-widest"
                >
                  <AlertCircle className="w-3 h-3 mr-2 text-red-500" />
                  Offline
                </Badge>
              )}
            </div>
            <CardTitle className="text-2xl font-black text-slate-900 tracking-tight">
              Select Your Wash
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4 pt-6 bg-white pb-10 px-6">
            {!isOnline && (
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex gap-3 items-start mb-6">
                <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-blue-900 leading-tight">Machine is currently offline</p>
                  <p className="text-xs text-blue-700 mt-1">You can still purchase a service code now and use it once the machine is back online.</p>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 gap-3">
              <button
                onClick={() => setServiceType("self_serve")}
                className={`p-5 rounded-[1.5rem] border-2 transition-all flex items-center justify-between text-left ${serviceType === "self_serve"
                  ? "border-teal-600 bg-teal-50/20"
                  : "border-slate-50 bg-slate-50/30 hover:border-slate-100"
                  }`}
              >
                <div className="flex gap-4">
                  <Smartphone
                    className={`w-10 h-10 ${serviceType === "self_serve" ? "text-teal-600" : "text-slate-400"}`}
                  />
                  <div>
                    <p className="font-bold text-slate-900 leading-tight">
                      Self-Service
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Scan & Wash instantly
                    </p>
                  </div>
                </div>
                <p className="text-lg font-black text-slate-900">
                  ${machine.price_self_serve}
                </p>
              </button>

              <button
                onClick={() => setServiceType("done_for_you")}
                className={`p-5 rounded-[1.5rem] border-2 transition-all flex items-center justify-between text-left ${serviceType === "done_for_you"
                  ? "border-blue-600 bg-blue-50/20"
                  : "border-slate-50 bg-slate-50/30 hover:border-slate-100"
                  }`}
              >
                <div className="flex gap-4">
                  <Zap
                    className={`w-10 h-10 ${serviceType === "done_for_you" ? "text-blue-600" : "text-slate-400"}`}
                  />
                  <div>
                    <p className="font-bold text-slate-900 leading-tight">
                      Done For You
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Professional Assistance
                    </p>
                  </div>
                </div>
                <p className="text-lg font-black text-slate-900">
                  ${machine.price_service}
                </p>
              </button>
            </div>

            <Button
              onClick={() => handleCheckout("direct")}
              disabled={isProcessing}
              size="lg"
              className={`w-full h-16 rounded-2xl text-lg font-black shadow-lg transition-all active:scale-95 mt-4 ${serviceType === "self_serve" ? "bg-teal-600" : "bg-blue-600"}`}
            >
              {isProcessing ? (
                <Loader2 className="animate-spin" />
              ) : (
                isOnline ? "Pay & Start Now" : "Buy Service Voucher"
              )}
            </Button>

            <p className="text-center text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-4">
              Stripe Secure Checkout
            </p>
          </CardContent>
        </Card>

        {/* Ownership Info */}
        <div className="mt-8 flex items-center justify-center gap-2 text-slate-400">
          <CheckCircle2 className="w-4 h-4" />
          <p className="text-xs font-medium">
            Verified PetScrub Terminal: {machine.name}
          </p>
        </div>
      </div>
    </div>
  );
}
