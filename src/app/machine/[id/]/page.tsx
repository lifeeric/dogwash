"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bath, Zap, Smartphone, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

export default function MachinePage() {
    const params = useParams();
    const machineId = params.id as string;
    const [machine, setMachine] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const [serviceType, setServiceType] = useState<"self_serve" | "done_for_you">("self_serve");
    const supabase = createClient();
    const { toast } = useToast();

    useEffect(() => {
        const fetchMachine = async () => {
            const { data, error } = await supabase
                .from("machines")
                .select(`
          *,
          profiles:owner_id (full_name)
        `)
                .eq("id", machineId)
                .single();

            if (error) {
                toast({ variant: "destructive", title: "Wait a moment", description: "This machine unit could not be found." });
            } else {
                setMachine(data);
            }
            setIsLoading(false);
        };

        if (machineId) fetchMachine();
    }, [machineId]);

    const handleCheckout = async () => {
        setIsProcessing(true);
        try {
            const response = await fetch("/api/checkout/session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    machine_id: machineId,
                    service_type: serviceType,
                    customer_email: "", // Guest checkout
                }),
            });

            const data = await response.json();
            if (data.checkout_url) {
                window.location.href = data.checkout_url;
            } else {
                throw new Error(data.error || "Failed to create checkout session");
            }
        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "Checkout Error",
                description: error.message,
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
                    The link you followed might be broken or the machine unit has been decommissioned.
                </p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 pb-12">
            {/* Header */}
            <div className="bg-slate-900 h-48 flex items-center justify-center relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/20 blur-[100px] rounded-full" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/20 blur-[100px] rounded-full" />
                <div className="relative text-center">
                    <div className="w-16 h-16 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Bath className="text-white w-8 h-8" />
                    </div>
                    <h1 className="text-white text-2xl font-bold">{machine.name}</h1>
                    <p className="text-white/60 text-sm mt-1">Powered by PetScrub</p>
                </div>
            </div>

            <div className="container max-w-lg mx-auto px-4 -mt-10">
                <Card className="rounded-[2.5rem] border-none shadow-xl overflow-hidden">
                    <CardHeader className="text-center pt-8 bg-white">
                        <div className="flex justify-center mb-4">
                            {machine.status === "online" ? (
                                <Badge className="bg-green-100 text-green-700 hover:bg-green-100 rounded-full px-4 py-1 text-xs font-bold uppercase tracking-wider">
                                    <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse" />
                                    Ready to Wash
                                </Badge>
                            ) : (
                                <Badge variant="outline" className="text-orange-500 border-orange-200 rounded-full px-4 py-1 text-xs font-bold uppercase">
                                    Currently Offline
                                </Badge>
                            )}
                        </div>
                        <CardTitle className="text-3xl font-black text-slate-900">Select Service</CardTitle>
                        <CardDescription className="text-slate-500">
                            Scan successful. Please choose your wash option below.
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-6 pt-6 bg-white pb-10">
                        <div className="grid grid-cols-1 gap-4">
                            {/* Self-Serve Option */}
                            <button
                                onClick={() => setServiceType("self_serve")}
                                className={`p-6 rounded-[2rem] border-2 transition-all flex items-center justify-between text-left group ${serviceType === "self_serve"
                                    ? "border-teal-600 bg-teal-50/50 shadow-lg shadow-teal-600/5 ring-4 ring-teal-50"
                                    : "border-slate-100 bg-white hover:border-slate-200"
                                    }`}
                            >
                                <div className="flex gap-4">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${serviceType === "self_serve" ? "bg-teal-600 text-white" : "bg-slate-50 text-slate-400 group-hover:bg-slate-100"
                                        }`}>
                                        <Smartphone className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-900 group-hover:text-teal-700 transition-colors">Self-Service</p>
                                        <p className="text-xs text-slate-500">Wash your pet yourself</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-lg font-black text-slate-900">${machine.price_self_serve}.00</p>
                                    <p className="text-[10px] text-slate-400 font-bold tracking-widest uppercase mt-1">15 Mins</p>
                                </div>
                            </button>

                            {/* Done-For-You Option */}
                            <button
                                onClick={() => setServiceType("done_for_you")}
                                className={`p-6 rounded-[2rem] border-2 transition-all flex items-center justify-between text-left group ${serviceType === "done_for_you"
                                    ? "border-blue-600 bg-blue-50/50 shadow-lg shadow-blue-600/5 ring-4 ring-blue-50"
                                    : "border-slate-100 bg-white hover:border-slate-200"
                                    }`}
                            >
                                <div className="flex gap-4">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${serviceType === "done_for_you" ? "bg-blue-600 text-white" : "bg-slate-50 text-slate-400 group-hover:bg-slate-100"
                                        }`}>
                                        <Zap className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-900 group-hover:text-blue-700 transition-colors">Done-For-You</p>
                                        <p className="text-xs text-slate-500">Professional groomer wash</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-lg font-black text-slate-900">${machine.price_service}.00</p>
                                    <p className="text-[10px] text-slate-400 font-bold tracking-widest uppercase mt-1">Full Service</p>
                                </div>
                            </button>
                        </div>

                        <div className="pt-4">
                            <Button
                                onClick={handleCheckout}
                                disabled={isProcessing || machine.status === "offline"}
                                size="lg"
                                className={`w-full h-16 rounded-[1.5rem] text-lg font-bold shadow-xl transition-all active:scale-95 ${serviceType === "self_serve"
                                    ? "bg-teal-600 hover:bg-teal-700 text-white shadow-teal-600/20"
                                    : "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20"
                                    }`}
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                        Negotiating Secure Payment...
                                    </>
                                ) : (
                                    "Proceed to Payment"
                                )}
                            </Button>
                            <p className="text-center text-[10px] text-slate-400 font-medium mt-6 uppercase tracking-[0.2em]">
                                🔒 Securely Handled by Stripe Connect
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* Info Area */}
                <div className="mt-8 grid grid-cols-2 gap-4">
                    <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm text-center">
                        <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center mx-auto mb-3">
                            <Bath className="text-teal-600 w-5 h-5" />
                        </div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Owner</p>
                        <p className="text-sm font-bold text-slate-900">{machine.profiles?.full_name}</p>
                    </div>
                    <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm text-center">
                        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center mx-auto mb-3">
                            <CheckCircle2 className="text-blue-600 w-5 h-5" />
                        </div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Platform</p>
                        <p className="text-sm font-bold text-slate-900">PetScrub IoT</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
