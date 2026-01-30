"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { CheckCircle2, Loader2, Monitor } from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Database } from "@/types/database.types";

type Role = Database["public"]["Tables"]["profiles"]["Row"]["role"];

type TransactionLedger = {
    id: string;
    created_at: string;
    amount_total: number | null;
    amount_platform_fee: number | null;
    amount_owner_net: number | null;
    machines: { name: string | null } | null;
};

type RevenueStats = {
    total: number;
    count: number;
    avg: number;
    platformFee: number;
    ownerNet: number;
};

export default function RevenuePage() {
    const [stats, setStats] = useState<RevenueStats | null>(null);
    const [transactions, setTransactions] = useState<TransactionLedger[]>([]);
    const [role, setRole] = useState<Role | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const supabase = createClient();
    const { toast } = useToast();

    const fetchRevenueData = useCallback(async () => {
        setIsLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data: profile, error: profileError } = await supabase
                .from("profiles")
                .select("role")
                .eq("id", user.id)
                .single();

            if (profileError) throw profileError;

            setRole(profile?.role || "customer");

            // Fetch dedicated transactions ledger
            let query = supabase
                .from("transactions")
                .select(`
                    *,
                    machines (name)
                `)
                .order("created_at", { ascending: false });

            if (profile?.role === "owner") {
                query = query.eq("owner_id", user.id);
            }

            const { data, error } = await query;

            if (error) throw error;

            const txs = (data as unknown as TransactionLedger[] | null) ?? [];
            setTransactions(txs);

            // Calculate Stats from Transactions table
            const total = txs.reduce((acc, curr) => acc + Number(curr.amount_total ?? 0), 0);
            const fees = txs.reduce((acc, curr) => acc + Number(curr.amount_platform_fee ?? 0), 0);
            const net = txs.reduce((acc, curr) => acc + Number(curr.amount_owner_net ?? 0), 0);
            const count = txs.length;
            const avg = count > 0 ? total / count : 0;

            setStats({
                total,
                count,
                avg,
                platformFee: fees,
                ownerNet: net
            });

        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Unknown error";
            toast({ variant: "destructive", title: "Error", description: message });
        } finally {
            setIsLoading(false);
        }
    }, [supabase, toast]);

    useEffect(() => {
        fetchRevenueData();
    }, [fetchRevenueData]);

    if (isLoading) {
        return (
            <div className="flex h-96 items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                        {role === 'admin' ? "Global Ledger" : "Your Earnings"}
                    </h1>
                    <p className="text-slate-500 mt-1">
                        {role === 'admin' ? "Auditing total platform revenue and machine splits." : "Real-time summary of your machine performance and net payouts."}
                    </p>
                </div>

                <div className="flex gap-2">
                    {/* <Button variant="outline" className="rounded-xl border-slate-200">
                        <Calendar className="w-4 h-4 mr-2" />
                        Last 30 Days
                    </Button>
                    <Button variant="outline" className="rounded-xl border-slate-200">
                        <Filter className="w-4 h-4 mr-2" />
                        Filter
                    </Button> */}
                </div>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="rounded-[2.5rem] border-none shadow-sm bg-slate-900 text-white overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/20 blur-[60px] rounded-full translate-x-12 -translate-y-12" />
                    <CardHeader className="pb-2">
                        <CardDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Gross Volume</CardDescription>
                        <CardTitle className="text-4xl font-black">${stats?.total?.toFixed(2)}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center text-teal-400 text-sm font-bold">
                            <CheckCircle2 className="w-4 h-4 mr-1" />
                            Audited Transactions
                        </div>
                    </CardContent>
                </Card>

                {role === 'admin' ? (
                    <Card className="rounded-[2.5rem] border-none shadow-sm bg-white overflow-hidden">
                        <CardHeader className="pb-2">
                            <CardDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Total Platform Fees</CardDescription>
                            <CardTitle className="text-4xl font-black text-slate-900">${stats?.platformFee?.toFixed(2)}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-slate-400 text-sm font-medium">Net revenue to PetScrub</p>
                        </CardContent>
                    </Card>
                ) : (
                    <Card className="rounded-[2.5rem] border-none shadow-sm bg-teal-50 overflow-hidden">
                        <CardHeader className="pb-2">
                            <CardDescription className="text-teal-600/60 font-bold uppercase text-[10px] tracking-widest">Your Net Earnings</CardDescription>
                            <CardTitle className="text-4xl font-black text-teal-700">${stats?.ownerNet?.toFixed(2)}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-teal-600/40 text-sm font-medium">After platform fee splits</p>
                        </CardContent>
                    </Card>
                )}

                <Card className="rounded-[2.5rem] border-none shadow-sm bg-white overflow-hidden">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Transaction Count</CardDescription>
                        <CardTitle className="text-4xl font-black text-slate-900">{stats?.count}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-slate-400 text-sm font-medium">Paid sessions recorded</p>
                    </CardContent>
                </Card>

                <Card className="rounded-[2.5rem] border-none shadow-sm bg-white overflow-hidden">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Avg. Ticket</CardDescription>
                        <CardTitle className="text-4xl font-black text-slate-900">${stats?.avg?.toFixed(2)}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-slate-400 text-sm font-medium">Per paid session</p>
                    </CardContent>
                </Card>
            </div>

            {/* Transaction Table */}
            <Card className="rounded-[2.5rem] border-none shadow-sm bg-white overflow-hidden">
                <CardHeader className="p-8 border-b border-slate-50">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-xl font-bold text-slate-900">Recent Transactions</CardTitle>
                            <CardDescription>Direct and split payments from vending units.</CardDescription>
                        </div>
                        {/* <Button variant="ghost" className="text-teal-600 font-bold">
                            Export CSV
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </Button> */}
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-50/50">
                            <TableRow className="hover:bg-transparent border-slate-50">
                                <TableHead className="pl-8 py-5 font-bold uppercase text-[10px] text-slate-400 tracking-wider">Date</TableHead>
                                <TableHead className="font-bold uppercase text-[10px] text-slate-400 tracking-wider">Machine</TableHead>
                                <TableHead className="font-bold uppercase text-[10px] text-slate-400 tracking-wider">Platform Fee</TableHead>
                                <TableHead className="font-bold uppercase text-[10px] text-slate-400 tracking-wider">Net Amount</TableHead>
                                <TableHead className="font-bold uppercase text-[10px] text-slate-400 tracking-wider">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {transactions.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-48 text-center text-slate-400">
                                        No transactions recorded in the ledger yet.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                transactions.map((tx) => (
                                    <TableRow key={tx.id} className="border-slate-50 hover:bg-slate-50/50 transition-colors">
                                        <TableCell className="pl-8 py-5">
                                            <div className="flex flex-col">
                                                <span className="font-bold text-slate-900">
                                                    {new Date(tx.created_at).toLocaleDateString()}
                                                </span>
                                                <span className="text-[10px] text-slate-400 uppercase font-medium">
                                                    {new Date(tx.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center">
                                                    <Monitor className="w-4 h-4 text-slate-400" />
                                                </div>
                                                <span className="font-medium text-slate-700">{tx.machines?.name || "Unknown Machine"}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <span className="text-slate-400 font-medium">${Number(tx.amount_platform_fee).toFixed(2)}</span>
                                        </TableCell>
                                        <TableCell>
                                            <span className="font-black text-slate-900">${Number(role === 'admin' ? tx.amount_total : tx.amount_owner_net).toFixed(2)}</span>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1.5 text-green-600 font-bold text-xs">
                                                <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                                                Verified
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
