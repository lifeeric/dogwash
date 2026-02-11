"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { RefreshCw, Search, History } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Database } from "@/types/database.types";

type LogRow = Database["public"]["Tables"]["device_logs"]["Row"] & {
    machines: { name: string | null } | null;
    profiles: { full_name: string | null; email: string | null } | null;
    payer: { full_name: string | null; email: string | null } | null;
};

export default function AdminLogsPage() {
    const [logs, setLogs] = useState<LogRow[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState("");
    const supabase = createClient();
    const { toast } = useToast();

    const fetchLogs = useCallback(async () => {
        setIsLoading(true);
        const { data, error } = await supabase
            .from("device_logs")
            .select(`
                *,
                machines (name),
                profiles:actor_id (full_name, email),
                payer:payer_id (full_name, email)
            `)
            .order("created_at", { ascending: false });

        if (error) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        } else {
            setLogs((data as unknown as LogRow[] | null) || []);
        }
        setIsLoading(false);
    }, [supabase, toast]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    const filteredLogs = logs.filter(log =>
        log.machines?.name?.toLowerCase().includes(search.toLowerCase()) ||
        log.action_type.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Audit Logs</h1>
                    <p className="text-slate-500 mt-1">Searchable history of all system activations and overrides.</p>
                </div>
                <button
                    onClick={fetchLogs}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                    <RefreshCw className={`w-5 h-5 text-slate-400 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            <Card className="rounded-[2rem] border-none shadow-sm overflow-hidden bg-white">
                <CardHeader className="border-b border-slate-50">
                    <div className="flex items-center gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                placeholder="Filter by machine or action..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10 h-10 bg-slate-50 border-none rounded-xl"
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-50/50">
                            <TableRow className="hover:bg-transparent border-slate-50">
                                <TableHead className="font-bold py-4">Timestamp</TableHead>
                                <TableHead className="font-bold">Machine</TableHead>
                                <TableHead className="font-bold">Action</TableHead>
                                <TableHead className="font-bold">Actor / Payer</TableHead>
                                <TableHead className="font-bold">Details</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array(5).fill(0).map((_, i) => (
                                    <TableRow key={i} className="animate-pulse">
                                        <TableCell colSpan={5} className="h-16 bg-slate-50/50" />
                                    </TableRow>
                                ))
                            ) : filteredLogs.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-64 text-center text-slate-400">
                                        <History className="w-12 h-12 mx-auto mb-4 opacity-10" />
                                        No logs found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredLogs.map((log) => (
                                    <TableRow key={log.id} className="border-slate-50 group">
                                        <TableCell className="text-xs text-slate-500">
                                            {new Date(log.created_at).toLocaleString()}
                                        </TableCell>
                                        <TableCell className="font-bold text-slate-900">
                                            {log.machines?.name || 'Unknown Unit'}
                                        </TableCell>
                                        <TableCell>
                                            <Badge className={`
                                                ${log.action_type === 'MANUAL_OVERRIDE' ? 'bg-orange-100 text-orange-700' :
                                                    log.action_type === 'SELF_SERVE' ? 'bg-teal-100 text-teal-700' :
                                                        'bg-blue-100 text-blue-700'} 
                                                border-none shadow-none rounded-lg
                                            `}>
                                                {log.action_type}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="text-xs">
                                                <p className="font-bold text-slate-700">{log.profiles?.full_name || log.payer?.full_name || log.profiles?.email || log.payer?.email || 'System'}</p>
                                                {(log.profiles?.full_name || log.payer?.full_name) && <p className="text-slate-400">{log.profiles?.email || log.payer?.email}</p>}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-[10px] font-mono text-slate-400">
                                            {log.amount_charged ? `$${log.amount_charged.toFixed(2)}` : 'No charge'}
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
