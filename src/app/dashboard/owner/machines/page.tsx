"use client";

import { useState, useEffect } from "react";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Monitor,
    TrendingUp,
    History,
    QrCode,
    RefreshCw,
    ExternalLink,
    ChevronRight,
    ShieldCheck
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { Database } from "@/types/database.types";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";

export default function OwnerMachinesPage() {
    const [machines, setMachines] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const supabase = createClient();
    const { toast } = useToast();

    useEffect(() => {
        const fetchMachines = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data, error } = await supabase
                .from("machines")
                .select("*")
                .eq("owner_id", user.id)
                .order("created_at", { ascending: false });

            if (error) {
                toast({ variant: "destructive", title: "Error", description: error.message });
            } else {
                setMachines(data || []);
            }
            setIsLoading(false);
        };

        fetchMachines();
    }, []);

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Your Portfolio</h1>
                    <p className="text-slate-500 mt-1">Monitor and manage your dog wash distribution.</p>
                </div>

                <Button className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-lg px-6 font-bold">
                    <History className="w-4 h-4 mr-2" />
                    View All Logs
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {isLoading ? (
                    [1, 2, 3].map((i) => (
                        <Card key={i} className="border-none shadow-sm rounded-[2rem] h-64 animate-pulse bg-white" />
                    ))
                ) : machines.length === 0 ? (
                    <Card className="lg:col-span-3 border-none shadow-sm rounded-[2rem] p-12 text-center">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Monitor className="text-slate-200 w-10 h-10" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900">No Machines Assigned</h3>
                        <p className="text-slate-500 mt-2 max-w-sm mx-auto">
                            Contact your Super Admin to provision and assign units to your tenant account.
                        </p>
                    </Card>
                ) : (
                    machines.map((machine) => (
                        <Card key={machine.id} className="border-none shadow-sm rounded-[2rem] overflow-hidden group hover:shadow-md transition-all">
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-teal-50 group-hover:text-teal-600 transition-colors">
                                        <Monitor className="w-6 h-6" />
                                    </div>
                                    {machine.status === "online" ? (
                                        <Badge className="bg-green-100 text-green-700 hover:bg-green-100 rounded-lg px-2 border-none">
                                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5" />
                                            Online
                                        </Badge>
                                    ) : (
                                        <Badge variant="outline" className="text-slate-400 border-slate-200 rounded-lg px-2">
                                            Offline
                                        </Badge>
                                    )}
                                </div>

                                <h3 className="text-xl font-bold text-slate-900">{machine.name}</h3>
                                <p className="text-xs font-mono text-slate-400 mt-1">{machine.id}</p>

                                <div className="grid grid-cols-2 gap-4 mt-6">
                                    <div className="bg-slate-50 rounded-2xl p-3">
                                        <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Self-Serve</p>
                                        <p className="text-lg font-bold text-slate-900">${machine.price_self_serve}.00</p>
                                    </div>
                                    <div className="bg-slate-50 rounded-2xl p-3">
                                        <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Service</p>
                                        <p className="text-lg font-bold text-teal-600">${machine.price_service}.00</p>
                                    </div>
                                </div>
                            </div>

                            <div className="border-t border-slate-50 bg-slate-50/50 p-4 flex items-center justify-between">
                                <Link href={`/machine/${machine.id}`} target="_blank">
                                    <Button variant="ghost" size="sm" className="text-slate-500 font-bold text-xs hover:text-teal-600 transition-colors">
                                        <QrCode className="w-4 h-4 mr-1.5" />
                                        View QR Page
                                    </Button>
                                </Link>
                                <Button variant="ghost" size="sm" className="text-slate-400 hover:text-slate-900 transition-colors">
                                    <ChevronRight className="w-5 h-5" />
                                </Button>
                            </div>
                        </Card>
                    ))
                )}
            </div>

            {/* Stripe Connect Section */}
            <Card className="rounded-[3rem] bg-teal-600 text-white border-none shadow-xl shadow-teal-600/20 overflow-hidden relative">
                <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2" />
                <CardContent className="p-12 lg:p-16 relative z-10 flex flex-col md:flex-row items-center gap-12">
                    <div className="flex-1 space-y-6">
                        <div className="inline-flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                            <ShieldCheck className="w-4 h-4" />
                            Payments Powered by Stripe
                        </div>
                        <h2 className="text-4xl lg:text-5xl font-black">Get Paid Instantly</h2>
                        <p className="text-teal-50 text-xl font-medium max-w-xl">
                            Connect your Stripe account to receive automated payouts from your dog wash fleet. PetScrub handles the split, you get the gold.
                        </p>
                        <Button className="bg-white text-teal-600 hover:bg-teal-50 h-14 px-10 rounded-2xl text-lg font-black shadow-lg shadow-black/10">
                            Connect Stripe Account
                        </Button>
                    </div>

                    <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-[2rem] w-full max-w-sm">
                        <p className="font-bold mb-6">Payment Preview</p>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center py-2 border-b border-white/10">
                                <span className="text-teal-100 font-medium">Customer Payment</span>
                                <span className="font-bold">$15.00</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-white/10">
                                <span className="text-teal-100 font-medium text-sm">Platform Fee (20%)</span>
                                <span className="font-bold text-sm text-red-200">-$3.00</span>
                            </div>
                            <div className="flex justify-between items-center pt-2">
                                <span className="text-white font-black">Your Share</span>
                                <span className="text-2xl font-black text-white">$12.00</span>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
