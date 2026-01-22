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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Bath,
    Key,
    ShieldAlert,
    Loader2,
    RefreshCw,
    Monitor
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { Database } from "@/types/database.types";
import { useToast } from "@/hooks/use-toast";

type Machine = Database['public']['Tables']['machines']['Row'];

export default function ContractorDashboard() {
    const [machines, setMachines] = useState<Machine[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [redeemCode, setRedeemCode] = useState("");
    const [isRedeeming, setIsRedeeming] = useState(false);
    const [selectedMachine, setSelectedMachine] = useState<string | null>(null);
    const supabase = createClient();
    const { toast } = useToast();

    const fetchMachines = async () => {
        setIsLoading(true);
        const { data, error } = await supabase
            .from("machines")
            .select("*")
            .order("name", { ascending: true });

        if (error) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        } else {
            setMachines(data || []);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        fetchMachines();
    }, []);

    const handleRedeem = async () => {
        if (!redeemCode || !selectedMachine) {
            toast({ variant: "destructive", title: "Missing Info", description: "Select a machine and enter the 6-digit code." });
            return;
        }

        setIsRedeeming(true);
        try {
            // 1. Validate code
            const { data: codeData, error: codeError } = await supabase
                .from("service_codes")
                .select("*")
                .eq("code", redeemCode)
                .eq("machine_id", selectedMachine)
                .eq("status", "pending")
                .single();

            if (codeError || !codeData) {
                toast({ variant: "destructive", title: "Invalid Code", description: "This code is invalid, expired, or already used." });
                setIsRedeeming(false);
                return;
            }

            // 2. Activate Machine
            const activeUntil = new Date();
            activeUntil.setMinutes(activeUntil.getMinutes() + 30); // 30 mins for service

            const { error: activeError } = await supabase
                .from("machines")
                .update({ active_until: activeUntil.toISOString() } as any)
                .eq("id", selectedMachine);

            if (activeError) throw activeError;

            // 3. Mark code as used
            await supabase
                .from("service_codes")
                .update({ status: "used", used_at: new Date().toISOString() } as any)
                .eq("id", codeData.id);

            // 4. Log Action
            const { data: { user } } = await supabase.auth.getUser();
            await supabase.from("device_logs").insert({
                machine_id: selectedMachine,
                actor_id: user?.id,
                action_type: "VOUCHER_REDEEM"
            } as any);

            toast({ title: "Machine Activated!", description: "The service wash has started." });
            setRedeemCode("");
        } catch (error: any) {
            toast({ variant: "destructive", title: "Redemption Failed", description: error.message });
        } finally {
            setIsRedeeming(false);
        }
    };

    const handleManualOverride = async (id: string, name: string) => {
        if (!confirm(`Are you sure you want to FORCE START ${name}? This action is logged for audit.`)) return;

        try {
            const activeUntil = new Date();
            activeUntil.setMinutes(activeUntil.getMinutes() + 15);

            await supabase
                .from("machines")
                .update({ active_until: activeUntil.toISOString() } as any)
                .eq("id", id);

            const { data: { user } } = await supabase.auth.getUser();
            await supabase.from("device_logs").insert({
                machine_id: id,
                actor_id: user?.id,
                action_type: "MANUAL_OVERRIDE"
            } as any);

            toast({ title: "Override Successful", description: `Unit ${name} activated manually.` });
            fetchMachines();
        } catch (error: any) {
            toast({ variant: "destructive", title: "Override Failed", description: error.message });
        }
    };

    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Service Terminal</h1>
                    <p className="text-slate-500 mt-1">Activate machines for "Done-For-You" customers.</p>
                </div>

                <Button variant="ghost" onClick={fetchMachines} className="text-slate-400">
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh Units
                </Button>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
                {/* Code Activation Card */}
                <Card className="rounded-[2.5rem] border-none shadow-xl shadow-slate-200/50 bg-white overflow-hidden">
                    <CardHeader className="bg-slate-900 text-white p-8">
                        <div className="flex items-center gap-3 mb-2">
                            <Key className="text-teal-400 w-5 h-5" />
                            <CardTitle>Voucher Redemption</CardTitle>
                        </div>
                        <CardDescription className="text-slate-400">
                            Enter the customer's 6-digit service code to begin.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 space-y-8">
                        <div className="space-y-4">
                            <Label>1. Select Machine Unit</Label>
                            <div className="grid grid-cols-1 gap-3">
                                {isLoading ? (
                                    <div className="h-20 animate-pulse bg-slate-50 rounded-2xl" />
                                ) : (
                                    <div className="flex flex-wrap gap-2">
                                        {machines.map((m) => (
                                            <button
                                                key={m.id}
                                                onClick={() => setSelectedMachine(m.id)}
                                                className={`px-4 py-3 rounded-xl border-2 transition-all flex items-center gap-2 ${selectedMachine === m.id
                                                    ? "border-teal-600 bg-teal-50 text-teal-700 font-bold"
                                                    : "border-slate-100 hover:border-slate-300 text-slate-600"
                                                    }`}
                                            >
                                                <Monitor className="w-4 h-4" />
                                                {m.name}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <Label>2. Customer Service Code</Label>
                            <Input
                                placeholder="e.g. 882910"
                                value={redeemCode}
                                onChange={(e) => setRedeemCode(e.target.value.replace(/\D/g, '').substring(0, 6))}
                                className="h-16 text-3xl font-black text-center tracking-[0.5em] rounded-2xl bg-slate-50 border-none shadow-inner"
                            />
                        </div>

                        <Button
                            onClick={handleRedeem}
                            disabled={isRedeeming || !selectedMachine || redeemCode.length < 6}
                            className="w-full h-16 bg-teal-600 hover:bg-teal-700 text-white rounded-2xl text-lg font-bold shadow-lg shadow-teal-600/20"
                        >
                            {isRedeeming ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify & Activate Machine"}
                        </Button>
                    </CardContent>
                </Card>

                {/* Units Quick Access */}
                <div className="space-y-6">
                    <h3 className="text-xl font-bold px-2">Assigned Machines</h3>
                    <div className="grid grid-cols-1 gap-4">
                        {isLoading ? (
                            [1, 2].map((i) => <div key={i} className="h-24 animate-pulse bg-white rounded-[1.5rem]" />)
                        ) : (
                            machines.map((machine) => (
                                <div key={machine.id} className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between group hover:shadow-md transition-all">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                                            <Bath className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-900">{machine.name}</p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className={`w-1.5 h-1.5 rounded-full ${machine.status === 'online' ? 'bg-green-500' : 'bg-slate-300'}`} />
                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{machine.status}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <Button
                                        variant="outline"
                                        onClick={() => handleManualOverride(machine.id, machine.name)}
                                        className="rounded-xl h-12 border-slate-200 font-bold text-slate-600 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 transition-all"
                                    >
                                        <Monitor className="w-4 h-4 mr-2" />
                                        Force Start
                                    </Button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
