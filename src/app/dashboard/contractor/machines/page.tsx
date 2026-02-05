"use client";

import { useCallback, useEffect, useState } from "react";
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
    Loader2,
    RefreshCw,
    Monitor
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Database } from "@/types/database.types";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";

type Machine = Database['public']['Tables']['machines']['Row'];
type AssignmentRow = { machine_id: string; machines: Machine | null };

export default function ContractorDashboard() {
    const [machines, setMachines] = useState<Machine[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [redeemCode, setRedeemCode] = useState("");
    const [isRedeeming, setIsRedeeming] = useState(false);
    const [selectedMachine, setSelectedMachine] = useState<string | null>(null);
    const [customerEmail, setCustomerEmail] = useState("");
    const [isOverriding, setIsOverriding] = useState<string | null>(null);

    const supabase = createClient();
    const { toast } = useToast();

    const fetchMachines = useCallback(async () => {
        setIsLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Fetch machines through assignments
        const { data, error } = await supabase
            .from("machine_assignments")
            .select(`
                machine_id,
                machines (*)
            `)
            .eq("user_id", user.id);

        if (error) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        } else {
            const assignmentRows = (data as unknown as AssignmentRow[] | null) || [];
            const assignedMachines = assignmentRows
                .map((a) => a.machines)
                .filter(Boolean) as Machine[];
            setMachines(assignedMachines);
        }
        setIsLoading(false);
    }, [supabase, toast]);

    useEffect(() => {
        fetchMachines();
    }, [fetchMachines]);

    const handleRedeem = async () => {
        if (!redeemCode || !selectedMachine) {
            toast({ variant: "destructive", title: "Missing Info", description: "Select a machine and enter the 6-digit code." });
            return;
        }

        setIsRedeeming(true);
        try {
            const response = await fetch("/api/voucher/redeem", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: redeemCode, machineId: selectedMachine }),
            });
            const data = await response.json();

            if (data.success) {
                toast({ title: "Machine Activated!", description: `${data.machineName} is now running.` });
                setRedeemCode("");
                setSelectedMachine(null);
                fetchMachines();
            } else {
                toast({ variant: "destructive", title: "Redemption Failed", description: data.error });
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Unknown error";
            toast({ variant: "destructive", title: "Error", description: message });
        } finally {
            setIsRedeeming(false);
        }
    };

    const handleOverride = async (machineId: string, currentActiveStatus: boolean) => {
        const action = currentActiveStatus ? 'STOP' : 'START';
        setIsOverriding(machineId);

        try {
            const response = await fetch("/api/machine/override", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    machineId,
                    action,
                    customerEmail: customerEmail || null
                }),
            });
            const data = await response.json();

            if (data.success) {
                toast({
                    title: action === 'START' ? "Override Activated" : "Override Stopped",
                    description: data.message
                });
                fetchMachines();
            } else {
                toast({ variant: "destructive", title: "Override Failed", description: data.error });
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Unknown error";
            toast({ variant: "destructive", title: "Error", description: message });
        } finally {
            setIsOverriding(null);
        }
    };

    const now = new Date().toISOString();

    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-slate-900 rounded-2xl flex items-center justify-center text-teal-400">
                        <Monitor className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Staff Terminal</h1>
                        <p className="text-slate-500 mt-0.5 font-medium">Provision & Manual Control Panel</p>
                    </div>
                </div>

                <Button variant="outline" onClick={fetchMachines} className="rounded-xl border-slate-200 font-bold hover:bg-slate-50">
                    <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                    Sync Units
                </Button>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-start">
                {/* 1. Code Activation Card (Priority Grid) */}
                <div className="lg:col-span-7 space-y-6">
                    <Card className="rounded-[2.5rem] border-none shadow-2xl shadow-slate-100 bg-white overflow-hidden">
                        <div className="bg-teal-600 p-8 text-white">
                            <div className="flex items-center gap-3 mb-2">
                                <Key className="text-teal-200 w-5 h-5" />
                                <h3 className="text-2xl font-black">Voucher Sync</h3>
                            </div>
                            <p className="text-teal-50/80 font-medium">Activate for &apos;Done-For-You&apos; customers.</p>
                        </div>
                        <CardContent className="p-8 space-y-8">
                            <div className="space-y-4">
                                <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Step 1: Target Unit</Label>
                                <div className="grid grid-cols-1 gap-3">
                                    {isLoading ? (
                                        <div className="h-20 animate-pulse bg-slate-50 rounded-2xl" />
                                    ) : (
                                        <div className="flex flex-wrap gap-2">
                                            {machines.map((m) => (
                                                <button
                                                    key={m.id}
                                                    onClick={() => setSelectedMachine(m.id)}
                                                    className={`px-5 py-4 rounded-2xl border-2 transition-all flex items-center gap-3 text-sm font-bold ${selectedMachine === m.id
                                                        ? "border-teal-600 bg-teal-50 text-teal-700 shadow-sm"
                                                        : "border-slate-50 bg-slate-50 text-slate-500 hover:border-slate-200"
                                                        }`}
                                                >
                                                    <div className={`w-3 h-3 rounded-full ${m.status === 'online' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-slate-300'}`} />
                                                    {m.name}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-4">
                                <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Step 2: Service Code</Label>
                                <Input
                                    placeholder="000000"
                                    value={redeemCode}
                                    onChange={(e) => setRedeemCode(e.target.value.replace(/\D/g, '').substring(0, 6))}
                                    className="h-20 text-4xl font-black text-center tracking-[0.5em] rounded-[1.5rem] bg-slate-50 border-none shadow-inner text-slate-900 focus:ring-teal-500"
                                />
                            </div>

                            <Button
                                onClick={handleRedeem}
                                disabled={isRedeeming || !selectedMachine || redeemCode.length < 6}
                                className="w-full h-16 bg-slate-900 hover:bg-black text-white rounded-2xl text-lg font-black shadow-xl"
                            >
                                {isRedeeming ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify & Activate"}
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                {/* 2. Manual Overrides (Secondary Control) */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="px-2">
                        <h3 className="text-xl font-black text-slate-900 tracking-tight">Manual Overrides</h3>
                        <p className="text-xs text-slate-400 font-bold uppercase mt-1">Direct Hardware Bypass</p>
                    </div>

                    <div className="space-y-4 px-2">
                        <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Optional: Attribute to Customer (Email)</Label>
                        <Input
                            value={customerEmail}
                            onChange={(e) => setCustomerEmail(e.target.value)}
                            placeholder="customer@example.com"
                            className="rounded-xl border-slate-100 bg-white h-10 text-sm shadow-sm"
                        />
                    </div>

                    <div className="space-y-4">
                        {isLoading ? (
                            [1, 2].map((i) => <div key={i} className="h-24 animate-pulse bg-white/50 rounded-[2rem]" />)
                        ) : machines.length === 0 ? (
                            <div className="p-12 text-center text-slate-400 border-2 border-dashed border-slate-100 rounded-[2.5rem] bg-slate-50/30 font-medium">
                                No units assigned.
                            </div>
                        ) : (
                            machines.map((machine) => {
                                const isActive = machine.active_until && machine.active_until > now;

                                return (
                                    <div key={machine.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-50 shadow-sm flex items-center justify-between transition-all hover:shadow-lg">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner ${isActive ? 'bg-orange-50 text-orange-600' : 'bg-slate-50 text-slate-300'}`}>
                                                <Bath className="w-7 h-7" />
                                            </div>
                                            <div>
                                                <p className="font-black text-slate-900 leading-tight">{machine.name}</p>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mt-0.5">
                                                    {isActive ? '● Force Active' : '○ Standby'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-col items-end gap-2">
                                            {isOverriding === machine.id ? (
                                                <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                                            ) : (
                                                <Switch
                                                    checked={!!isActive}
                                                    onCheckedChange={() => handleOverride(machine.id, !!isActive)}
                                                    className="data-[state=checked]:bg-orange-500"
                                                />
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                        <div className="p-4 bg-orange-50/50 rounded-2xl border border-orange-100 mt-4">
                            <p className="text-[10px] font-bold text-orange-700 leading-relaxed uppercase tracking-tight">
                                ⚠ Overrides bypass payment. All actions are logged under your identity for auditing.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
