"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CheckCircle2, ArrowRight, Smartphone, Key, Loader2, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function SuccessContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const sessionId = searchParams.get("session_id");
    const [loading, setLoading] = useState(true);
    const [voucherCode, setVoucherCode] = useState<string | null>(null);
    const [isActivating, setIsActivating] = useState(false);
    const supabase = createClient();
    const { toast } = useToast();

    useEffect(() => {
        const fetchTransactionDetails = async () => {
            if (!sessionId) {
                setLoading(false);
                return;
            }

            // Poll for voucher code (webhook might take a second)
            let attempts = 0;
            while (attempts < 5) {
                // First get the transaction to find machine_id and payer_id
                const { data } = await supabase
                    .from("transactions")
                    .select("machine_id, payer_id")
                    .eq("stripe_session_id", sessionId)
                    .single();

                const transaction = data as unknown as { machine_id: string; payer_id: string | null } | null;

                if (transaction) {
                    // Then look up the voucher code from service_codes
                    if (!transaction.payer_id) {
                        await new Promise(r => setTimeout(r, 1000));
                        attempts++;
                        continue;
                    }

                    const { data: serviceCode } = await supabase
                        .from("service_codes")
                        .select("code")
                        .eq("machine_id", transaction.machine_id)
                        .eq("creator_id", transaction.payer_id)
                        .eq("status", "pending")
                        .order("created_at", { ascending: false })
                        .limit(1)
                        .single();

                    if (serviceCode?.code) {
                        setVoucherCode(serviceCode.code);
                        break;
                    }
                }

                await new Promise(r => setTimeout(r, 1000));
                attempts++;
            }
            setLoading(false);
        };

        fetchTransactionDetails();
    }, [sessionId, supabase]);

    const handleActivateNow = async () => {
        if (!voucherCode) return;
        setIsActivating(true);
        try {
            const response = await fetch("/api/voucher/redeem", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: voucherCode }),
            });
            const data = await response.json();

            if (data.success) {
                toast({
                    title: "Machine Activated!",
                    description: `${data.machineName} is now running. Enjoy your wash!`
                });
                // Optionally redirect to a "washing in progress" page
                setTimeout(() => router.push("/"), 3000);
            } else {
                toast({
                    variant: "destructive",
                    title: "Activation Failed",
                    description: data.error
                });
            }
        } catch (error: unknown) {
            toast({
                variant: "destructive",
                title: "Error",
                description: error instanceof Error ? error.message : "Unknown error"
            });
        } finally {
            setIsActivating(false);
        }
    };

    console.log("voucherCode", voucherCode);

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md rounded-[2.5rem] border-none shadow-2xl overflow-hidden text-center">
                <div className="h-32 bg-teal-600 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 blur-2xl rounded-full" />
                    <CheckCircle2 className="text-white w-16 h-16 relative z-10" />
                </div>

                <CardHeader className="pt-8">
                    <CardTitle className="text-3xl font-black text-slate-900">Payment Successful!</CardTitle>
                    <CardDescription className="text-lg font-medium text-slate-500 mt-2">
                        {voucherCode ? "Your service code is ready" : "Processing your order..."}
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-6 pb-10">
                    {loading ? (
                        <div className="py-8">
                            <Loader2 className="w-8 h-8 animate-spin mx-auto text-teal-600" />
                            <p className="text-xs text-slate-400 mt-2">Retrieving activation details...</p>
                        </div>
                    ) : voucherCode ? (
                        <>
                            <div className="bg-slate-900 p-8 rounded-[2rem] shadow-xl shadow-slate-900/20">
                                <div className="flex flex-col items-center gap-4">
                                    <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-md">
                                        <Key className="text-teal-400 w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-400 text-sm uppercase tracking-widest mb-2">Service Voucher Code</p>
                                        <p className="text-5xl font-black text-white tracking-[0.2em]">{voucherCode}</p>
                                    </div>
                                    <p className="text-xs text-slate-400 max-w-[280px] mx-auto mt-2">
                                        Save this code to activate your wash later, or use the button below to start now.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3">
                                <Button
                                    onClick={handleActivateNow}
                                    disabled={isActivating}
                                    size="lg"
                                    className="w-full h-16 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-black text-lg shadow-lg shadow-teal-600/20"
                                >
                                    {isActivating ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin mr-2" />
                                            Activating...
                                        </>
                                    ) : (
                                        <>
                                            <Zap className="w-5 h-5 mr-2" />
                                            Activate Machine Now
                                        </>
                                    )}
                                </Button>

                                <Link href="/" className="block">
                                    <Button
                                        variant="outline"
                                        size="lg"
                                        className="w-full h-14 rounded-xl border-slate-200 font-bold group"
                                    >
                                        Save for Later
                                        <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </Button>
                                </Link>
                            </div>
                        </>
                    ) : (
                        <div className="bg-teal-50 p-6 rounded-[2rem] border border-teal-100">
                            <div className="flex items-center gap-4 text-left">
                                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">
                                    <Smartphone className="text-teal-600 w-6 h-6 animate-pulse" />
                                </div>
                                <div>
                                    <p className="font-bold text-slate-900">Activating Unit...</p>
                                    <p className="text-xs text-slate-500">The machine will turn on in ~3 seconds.</p>
                                </div>
                            </div>
                        </div>
                    )}

                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                        Receipt sent to your email
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}

export default function SuccessPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen flex items-center justify-center text-slate-400">
                    Loading...
                </div>
            }
        >
            <SuccessContent />
        </Suspense>
    );
}
