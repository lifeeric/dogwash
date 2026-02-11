"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Card,
    CardContent
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Monitor,
    History as HistoryIcon,
    QrCode,
    ShieldCheck,
    Loader2,
    Plus,
    ChevronRight,
    Key,
    AlertCircle,
    Settings,
    Trash2
} from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { Database } from "@/types/database.types";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { getMachineStatus } from "@/lib/machine-utils";
import QRCode from "qrcode";
import Image from "next/image";
import { useState as useReactState } from "react";
import { Download } from "lucide-react";

type Machine = Database["public"]["Tables"]["machines"]["Row"];
type Assignment = {
    id: string;
    machine_id: string;
    profiles?: { full_name: string | null; email: string | null } | null;
};
type AssignmentInsert = {
    machine_id: string;
    user_id: string;
};

export default function OwnerMachinesPage() {
    const [machines, setMachines] = useState<Machine[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isConnecting, setIsConnecting] = useState(false);
    const [stripeConnectId, setStripeConnectId] = useState<string | null>(null);
    const [assignments, setAssignments] = useState<Record<string, Assignment[]>>({});
    const supabase = createClient();
    const { toast } = useToast();

    const fetchMachines = useCallback(async () => {
        setIsLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("stripe_connect_id")
            .eq("id", user.id)
            .single();

        if (profileError) {
            toast({ variant: "destructive", title: "Error", description: profileError.message });
        } else {
            setStripeConnectId(profile?.stripe_connect_id ?? null);
        }

        const { data, error } = await supabase
            .from("machines")
            .select("*")
            .eq("owner_id", user.id)
            .order("created_at", { ascending: false });

        if (error) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        } else {
            setMachines((data as Machine[] | null) || []);
            // Fetch assignments for these machines
            const machineIds = (data || []).map(m => m.id);
            if (machineIds.length > 0) {
                const { data: assignData } = await supabase
                    .from("machine_assignments")
                    .select("*, profiles!machine_assignments_user_id_fkey(full_name, email)")
                    .in("machine_id", machineIds);

                const assignmentMap: Record<string, Assignment[]> = {};
                (assignData as Assignment[] | null || []).forEach(a => {
                    if (!assignmentMap[a.machine_id]) assignmentMap[a.machine_id] = [];
                    assignmentMap[a.machine_id].push(a);
                });
                setAssignments(assignmentMap);
            }
        }
        setIsLoading(false);
    }, [supabase, toast]);

    useEffect(() => {
        fetchMachines();
    }, [fetchMachines]);

    const [assigningMachine, setAssigningMachine] = useState<Machine | null>(null);
    const [groomerEmail, setGroomerEmail] = useState("");
    const [isAssigning, setIsAssigning] = useState(false);

    const [redeemCode, setRedeemCode] = useState("");
    const [isRedeeming, setIsRedeeming] = useState(false);
    const [isRedeemDialogOpen, setIsRedeemDialogOpen] = useState(false);

    const handleAssignGroomer = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsAssigning(true);
        try {
            if (!assigningMachine) {
                toast({ variant: "destructive", title: "Error", description: "No machine selected." });
                setIsAssigning(false);
                return;
            }
            // Updated to use Secure Lookup API (Bypasses RLS)
            const response = await fetch("/api/profiles/lookup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: groomerEmail }),
            });
            const data = await response.json();

            if (!response.ok) {
                toast({ variant: "destructive", title: "User not found", description: data.error || "Ensure the groomer has signed up." });
                setIsAssigning(false);
                return;
            }

            const user = data.user;

            const assignmentPayload: AssignmentInsert = {
                machine_id: assigningMachine.id,
                user_id: user.id
            };

            const { error: assignError } = await supabase
                .from("machine_assignments")
                .insert(assignmentPayload);

            if (assignError) {
                if (assignError.code === '23505') {
                    toast({ variant: "destructive", title: "Error", description: "User is already assigned to this machine." });
                } else {
                    throw assignError;
                }
            } else {
                toast({ title: "Groomer Assigned", description: "They can now access this unit in their dashboard." });
                setGroomerEmail("");
                setAssigningMachine(null);
                fetchMachines();
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Unknown error";
            toast({ variant: "destructive", title: "Assignment Failed", description: message });
        } finally {
            setIsAssigning(false);
        }
    };

    const handleRedeem = async () => {
        if (redeemCode.length < 6) return;
        setIsRedeeming(true);
        try {
            const response = await fetch("/api/voucher/redeem", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: redeemCode }),
            });
            const data = await response.json();

            if (data.success) {
                toast({ title: "Voucher Redeemed!", description: `Machine ${data.machineName} is now active.` });
                setRedeemCode("");
                setIsRedeemDialogOpen(false);
                fetchMachines(); // Refresh statuses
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

    const handleRemoveAssignment = async (assignmentId: string) => {
        if (!confirm("Are you sure you want to remove this groomer's access?")) return;
        const { error } = await supabase.from("machine_assignments").delete().eq("id", assignmentId);
        if (error) {
            toast({ variant: "destructive", title: "Exclusion Failed", description: error.message });
        } else {
            fetchMachines();
        }
    };

    const handleStripeConnect = async () => {
        setIsConnecting(true);
        try {
            const response = await fetch("/api/stripe/connect/onboard", {
                method: "POST",
            });
            const data = await response.json();

            if (data.url) {
                window.location.href = data.url;
            } else {
                toast({
                    variant: "destructive",
                    title: "Connection Failed",
                    description: data.error || "Could not generate onboarding link.",
                });
            }
        } catch (error: unknown) {
            toast({
                variant: "destructive",
                title: "Error",
                description: error instanceof Error ? error.message : "An unexpected error occurred.",
            });
        } finally {
            setIsConnecting(false);
        }
    };

    const handleStripeDashboard = async () => {
        setIsConnecting(true);
        try {
            const response = await fetch("/api/stripe/connect/login", {
                method: "POST",
            });
            const data = await response.json();

            if (data.url) {
                window.location.href = data.url;
            } else {
                toast({
                    variant: "destructive",
                    title: "Unable to open Stripe",
                    description: data.error || "No Stripe account found.",
                });
            }
        } catch (error: unknown) {
            toast({
                variant: "destructive",
                title: "Error",
                description: error instanceof Error ? error.message : "An unexpected error occurred.",
            });
        } finally {
            setIsConnecting(false);
        }
    };

    // --- New Owner Capabilities (Pricing & QR) ---
    const [isPricingDialogOpen, setIsPricingDialogOpen] = useState(false);
    const [selectedPricingMachine, setSelectedPricingMachine] = useState<Machine | null>(null);
    const [pricingForm, setPricingForm] = useState({ self_serve: 15, service: 35 });
    const [isUpdatingPricing, setIsUpdatingPricing] = useState(false);

    const [isQrDialogOpen, setIsQrDialogOpen] = useState(false);
    const [selectedQrMachine, setSelectedQrMachine] = useState<Machine | null>(null);
    const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

    const handleOpenPricing = (machine: Machine) => {
        setSelectedPricingMachine(machine);
        setPricingForm({
            self_serve: machine.price_self_serve || 15,
            service: machine.price_service || 35
        });
        setIsPricingDialogOpen(true);
    };

    const handleUpdatePricing = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedPricingMachine) return;
        setIsUpdatingPricing(true);

        try {
            const response = await fetch("/api/machine/update-pricing", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    machineId: selectedPricingMachine.id,
                    priceSelfServe: pricingForm.self_serve,
                    priceService: pricingForm.service
                }),
            });
            const data = await response.json();

            if (!data.success) throw new Error(data.error || "Failed to update pricing");

            toast({ title: "Pricing Updated", description: "Your machine pricing has been synchronized." });
            setIsPricingDialogOpen(false);
            fetchMachines();
        } catch (error: any) {
            toast({ variant: "destructive", title: "Update Failed", description: error.message });
        } finally {
            setIsUpdatingPricing(false);
        }
    };

    const handleViewQr = async (machine: Machine) => {
        setSelectedQrMachine(machine);
        setIsQrDialogOpen(true);
        try {
            const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (typeof window !== "undefined" ? window.location.origin : "");
            const machineUrl = `${baseUrl}/machine/${machine.id}`;
            const url = await QRCode.toDataURL(machineUrl, {
                width: 400,
                margin: 2,
                color: {
                    dark: "#0f172a",
                    light: "#ffffff"
                }
            });
            setQrDataUrl(url);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Failed to generate QR code.";
            toast({ variant: "destructive", title: "QR Error", description: message });
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Your Portfolio</h1>
                    <p className="text-slate-500 mt-1">Monitor and manage your dog wash distribution.</p>
                </div>

                <div className="flex gap-2">
                    <Dialog open={isRedeemDialogOpen} onOpenChange={setIsRedeemDialogOpen}>
                        <DialogTrigger asChild>
                            <Button className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl shadow-sm px-4 font-bold">
                                <Key className="w-4 h-4 mr-2" />
                                Redeem Voucher
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="rounded-[2rem]">
                            <DialogHeader>
                                <DialogTitle>Redeem Service Voucher</DialogTitle>
                                <DialogDescription>Enter the 6-digit code provided by the customer.</DialogDescription>
                            </DialogHeader>
                            <div className="py-4">
                                <Input
                                    placeholder="e.g. 882910"
                                    className="text-center text-3xl tracking-[0.5em] font-black h-20 rounded-2xl border-2 border-slate-100 bg-slate-50 focus:border-teal-500 focus:bg-white transition-all"
                                    value={redeemCode}
                                    onChange={(e) => setRedeemCode(e.target.value.replace(/\D/g, '').substring(0, 6))}
                                />
                            </div>
                            <DialogFooter>
                                <Button onClick={handleRedeem} disabled={redeemCode.length < 6 || isRedeeming} className="w-full h-14 rounded-xl bg-teal-600 hover:bg-teal-700 text-lg font-bold">
                                    {isRedeeming ? <Loader2 className="animate-spin" /> : "Verify & Activate Machine"}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>

                    <Link href="/dashboard/revenue">
                        <Button className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-lg px-6 font-bold">
                            <HistoryIcon className="w-4 h-4 mr-2" />
                            View Ledger
                        </Button>
                    </Link>
                </div>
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
                                    {(() => {
                                        const isActuallyOnline = getMachineStatus(machine.last_sync, machine.status) === "online";

                                        return isActuallyOnline ? (
                                            <Badge className="bg-green-100 text-green-700 hover:bg-green-100 rounded-lg px-2 border-none">
                                                <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5" />
                                                Online
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-red-500 border-red-200 bg-red-50 rounded-lg px-2 flex items-center">
                                                <AlertCircle className="w-3 h-3 mr-1.5" />
                                                Offline
                                            </Badge>
                                        );
                                    })()}
                                </div>

                                <h3 className="text-xl font-bold text-slate-900">{machine.name}</h3>
                                <p className="text-xs font-mono text-slate-400 mt-1">{machine.id}</p>

                                <div className="grid grid-cols-2 gap-4 mt-6">
                                    <button
                                        onClick={() => handleOpenPricing(machine)}
                                        className="bg-slate-50 rounded-2xl p-3 text-left hover:bg-teal-50 hover:ring-1 hover:ring-teal-200 transition-all group/pricing"
                                    >
                                        <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Self-Serve</p>
                                        <div className="flex items-center justify-between">
                                            <p className="text-lg font-bold text-slate-900">${machine.price_self_serve}.00</p>
                                            <Settings className="w-3 h-3 text-slate-300 group-hover/pricing:text-teal-600" />
                                        </div>
                                    </button>
                                    <button
                                        onClick={() => handleOpenPricing(machine)}
                                        className="bg-slate-50 rounded-2xl p-3 text-left hover:bg-blue-50 hover:ring-1 hover:ring-blue-200 transition-all group/pricing"
                                    >
                                        <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Service</p>
                                        <div className="flex items-center justify-between">
                                            <p className="text-lg font-bold text-blue-600">${machine.price_service}.00</p>
                                            <Settings className="w-3 h-3 text-slate-300 group-hover/pricing:text-blue-600" />
                                        </div>
                                    </button>
                                </div>
                            </div>

                            <div className="border-t border-slate-50 bg-slate-50/50 p-4 flex items-center justify-between">
                                <div className="flex -space-x-2">
                                    {(assignments[machine.id] || []).map((a) => (
                                        <Dialog key={a.id}>
                                            <DialogTrigger asChild>
                                                <div
                                                    title={a.profiles?.full_name ? `${a.profiles.full_name} (${a.profiles.email})` : a.profiles?.email || 'Unknown Contractor'}
                                                    className="w-8 h-8 rounded-full bg-white border-2 border-slate-50 flex items-center justify-center text-[10px] font-bold text-slate-400 group/avatar relative cursor-pointer hover:border-red-200 transition-colors"
                                                >
                                                    {a.profiles?.full_name?.charAt(0) || '?'}
                                                </div>
                                            </DialogTrigger>
                                            <DialogContent className="rounded-[2rem] sm:max-w-xs">
                                                <DialogHeader>
                                                    <DialogTitle className="text-xl font-bold">Manage Access</DialogTitle>
                                                    <DialogDescription>
                                                        Revoke machine access for this contractor?
                                                    </DialogDescription>
                                                </DialogHeader>
                                                <div className="bg-slate-50 p-4 rounded-2xl space-y-1">
                                                    <p className="font-bold text-slate-900">{a.profiles?.full_name || a.profiles?.email}</p>
                                                    {a.profiles?.full_name && <p className="text-xs text-slate-500">{a.profiles?.email}</p>}
                                                </div>
                                                <DialogFooter>
                                                    <Button
                                                        variant="destructive"
                                                        className="w-full h-12 rounded-xl font-bold"
                                                        onClick={() => handleRemoveAssignment(a.id)}
                                                    >
                                                        <Trash2 className="w-4 h-4 mr-2" />
                                                        Remove Access
                                                    </Button>
                                                </DialogFooter>
                                            </DialogContent>
                                        </Dialog>
                                    ))}
                                    <Dialog open={assigningMachine?.id === machine.id} onOpenChange={(open) => !open && setAssigningMachine(null)}>
                                        <DialogTrigger asChild>
                                            <button
                                                onClick={() => setAssigningMachine(machine)}
                                                className="w-8 h-8 rounded-full bg-slate-100 border-2 border-dashed border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </DialogTrigger>
                                        <DialogContent className="rounded-[2rem] sm:max-w-md">
                                            <form onSubmit={handleAssignGroomer}>
                                                <DialogHeader>
                                                    <DialogTitle>Assign Contractor Groomer</DialogTitle>
                                                    <DialogDescription>
                                                        Grant a groomer service access to <strong>{machine.name}</strong>.
                                                    </DialogDescription>
                                                </DialogHeader>
                                                <div className="py-6 space-y-4">
                                                    <div className="space-y-2">
                                                        <Label>Groomer Email</Label>
                                                        <Input
                                                            placeholder="groomer@example.com"
                                                            value={groomerEmail}
                                                            onChange={(e) => setGroomerEmail(e.target.value)}
                                                            required
                                                            className="rounded-xl h-12"
                                                        />
                                                        <p className="text-[10px] text-slate-400">Groomers must have a PetScrub account to be assigned.</p>
                                                    </div>
                                                </div>
                                                <DialogFooter>
                                                    <Button type="submit" disabled={isAssigning} className="w-full h-12 rounded-xl bg-slate-900 font-bold">
                                                        {isAssigning ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm Assignment"}
                                                    </Button>
                                                </DialogFooter>
                                            </form>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleViewQr(machine)}
                                        className="text-slate-500 font-bold text-xs hover:text-teal-600 transition-colors"
                                    >
                                        <QrCode className="w-4 h-4" />
                                    </Button>
                                    <Button variant="ghost" size="sm" className="text-slate-400 hover:text-slate-900 transition-colors">
                                        <ChevronRight className="w-5 h-5" />
                                    </Button>
                                </div>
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
                        {stripeConnectId ? (
                            <div className="flex flex-col sm:flex-row gap-3">
                                <Button
                                    onClick={handleStripeDashboard}
                                    disabled={isConnecting}
                                    className="bg-white text-teal-600 hover:bg-teal-50 h-14 px-10 rounded-2xl text-lg font-black shadow-lg shadow-black/10"
                                >
                                    {isConnecting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Open Stripe Dashboard"}
                                </Button>
                                <div className="text-sm text-teal-100 font-semibold">Connected</div>
                            </div>
                        ) : (
                            <Button
                                onClick={handleStripeConnect}
                                disabled={isConnecting}
                                className="bg-white text-teal-600 hover:bg-teal-50 h-14 px-10 rounded-2xl text-lg font-black shadow-lg shadow-black/10"
                            >
                                {isConnecting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Connect Stripe Account"}
                            </Button>
                        )}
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

            {/* Edit Pricing Dialog */}
            <Dialog open={isPricingDialogOpen} onOpenChange={setIsPricingDialogOpen}>
                <DialogContent className="rounded-[2rem] sm:max-w-md">
                    <form onSubmit={handleUpdatePricing}>
                        <DialogHeader>
                            <DialogTitle className="text-2xl font-bold">Edit Machine Pricing</DialogTitle>
                            <DialogDescription>
                                Set the base prices for <strong>{selectedPricingMachine?.name}</strong>.
                                Changes take effect immediately for all customers.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="py-8 space-y-6">
                            <div className="space-y-3">
                                <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Self-Serve Price ($)</Label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">$</span>
                                    <Input
                                        type="number"
                                        value={pricingForm.self_serve}
                                        onChange={(e) => setPricingForm({ ...pricingForm, self_serve: parseInt(e.target.value) })}
                                        className="rounded-2xl h-14 pl-10 text-lg font-bold bg-slate-50 border-none focus:bg-white transition-all shadow-inner"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="space-y-3">
                                <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Done For You Price ($)</Label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">$</span>
                                    <Input
                                        type="number"
                                        value={pricingForm.service}
                                        onChange={(e) => setPricingForm({ ...pricingForm, service: parseInt(e.target.value) })}
                                        className="rounded-2xl h-14 pl-10 text-lg font-bold bg-slate-50 border-none focus:bg-white transition-all shadow-inner"
                                        required
                                    />
                                </div>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                type="submit"
                                disabled={isUpdatingPricing}
                                className="w-full h-14 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-black text-lg shadow-lg shadow-teal-600/20"
                            >
                                {isUpdatingPricing ? <Loader2 className="w-6 h-6 animate-spin" /> : "Save Pricing Configuration"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* QR Code Dialog (Owner) */}
            <Dialog open={isQrDialogOpen} onOpenChange={setIsQrDialogOpen}>
                <DialogContent className="rounded-[2rem] sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold">Activation QR Code</DialogTitle>
                        <DialogDescription>
                            Scan this code with a smartphone to activate <strong>{selectedQrMachine?.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-8 flex flex-col items-center justify-center">
                        <div className="p-4 bg-white rounded-[2rem] shadow-inner border border-slate-100">
                            {qrDataUrl ? (
                                <Image
                                    src={qrDataUrl}
                                    alt="Machine activation QR code"
                                    width={256}
                                    height={256}
                                    className="w-64 h-64 rounded-xl"
                                    unoptimized
                                />
                            ) : (
                                <div className="w-64 h-64 flex items-center justify-center text-slate-400">
                                    <Loader2 className="w-10 h-10 animate-spin" />
                                </div>
                            )}
                        </div>
                        <p className="mt-6 text-sm font-bold text-slate-900 truncate max-w-full px-4">
                            ID: {selectedQrMachine?.id}
                        </p>
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mt-1">
                            Physical Machine Tag Required
                        </p>
                    </div>

                    <DialogFooter>
                        <Button
                            onClick={() => {
                                const link = document.createElement('a');
                                link.download = `QR-${selectedQrMachine?.name}.png`;
                                link.href = qrDataUrl || '';
                                link.click();
                            }}
                            className="w-full bg-slate-900 hover:bg-black text-white rounded-xl h-12 font-bold"
                        >
                            <Download className="w-4 h-4 mr-2" />
                            Download QR Image
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
