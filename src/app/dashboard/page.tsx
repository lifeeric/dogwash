import { redirect } from "next/navigation";
import { getUserProfile } from "@/lib/auth-utils";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from "@/components/ui/card";
import {
    Bath,
    Monitor,
    TrendingUp,
    CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Database } from "@/types/database.types";
import { getMachineStatus, isMachineOnline } from "@/lib/machine-utils";

type Machine = Database['public']['Tables']['machines']['Row'];
type DeviceLog = Database['public']['Tables']['device_logs']['Row'] & {
    machines: { name: string; owner_id: string | null } | null;
    actor: { email: string; full_name: string | null } | null;
};
type RevenueRow = {
    amount_total: number | null;
    amount_platform_fee: number | null;
    amount_owner_net: number | null;
};
type AssignmentRow = { machine_id: string };

export default async function DashboardPage() {
    const profile = await getUserProfile();
    const supabase = createClient();

    if (!profile) {
        redirect("/");
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const now = new Date().toISOString();

    // 1. Fetch Revenue (Filtered by role)
    // We now use the 'transactions' ledger for accurate financial reporting
    let revenueQuery = supabase
        .from("transactions")
        .select(`amount_total, amount_platform_fee, amount_owner_net`)
        .gte("created_at", startOfToday.toISOString())
        .eq("status", "completed");

    if (profile.role === "owner") {
        revenueQuery = revenueQuery.eq("owner_id", profile.id);
    }

    const { data: revenueData } = await revenueQuery;

    // Sum up the correct field based on role (Admin sees Gross, Owner sees Net)
    const revenueRows = (revenueData as RevenueRow[] | null) || [];
    const totalToday = revenueRows.reduce((acc, curr) => {
        const amount = profile.role === 'admin' ? curr.amount_total : curr.amount_owner_net;
        return acc + Number(amount || 0);
    }, 0);

    // 2. Fetch Active Sessions & Fleet Status
    let machinesQuery = supabase.from("machines").select("*");

    if (profile.role === "owner") {
        machinesQuery = machinesQuery.eq("owner_id", profile.id);
    } else if (profile.role === "contractor") {
        // Find assigned machines via machine_assignments
        const { data: assignments } = await supabase.from("machine_assignments").select("machine_id").eq("user_id", profile.id);
        const assignedIds = (assignments as AssignmentRow[] | null)?.map(a => a.machine_id) || [];
        machinesQuery = machinesQuery.in("id", assignedIds);
    }

    const { data: machinesData } = await machinesQuery;
    const rawMachines = (machinesData as Machine[] | null) || [];

    // Apply real-time heartbeat status
    const machines = rawMachines.map(m => ({
        ...m,
        heartbeatStatus: getMachineStatus(m.last_sync, m.status)
    }));

    const totalMachines = machines.length;
    const activeSessions = machines.filter(m => m.active_until && m.active_until > now).length;
    const offlineMachines = machines.filter(m => m.heartbeatStatus === "offline").length;

    // 3. Recent Activity
    let activityQuery = supabase
        .from("device_logs")
        .select(`
            *,
            machines (name, owner_id),
            actor:actor_id (email, full_name)
        `)
        .order("created_at", { ascending: false })
        .limit(10);

    if (profile.role === "owner") {
        const machineIds = machines.map(m => m.id);
        activityQuery = activityQuery.in("machine_id", machineIds);
    } else if (profile.role === "contractor") {
        const { data: assignments } = await supabase.from("machine_assignments").select("machine_id").eq("user_id", profile.id);
        const assignedIds = (assignments as AssignmentRow[] | null)?.map(a => a.machine_id) || [];
        activityQuery = activityQuery.in("machine_id", assignedIds);
    }

    const { data: logsData } = await activityQuery;
    const logs = (logsData as DeviceLog[] | null) || [];

    const stats = [
        {
            title: "Revenue (Today)",
            value: `$${totalToday.toFixed(2)}`,
            change: profile.role === 'admin' ? "Global Sales" : "Your Share",
            positive: true,
            icon: TrendingUp,
            color: "text-teal-600",
            bg: "bg-teal-50",
            hidden: profile.role === 'contractor'
        },
        {
            title: "Active Sessions",
            value: `${activeSessions} Units`,
            change: "Running now",
            positive: true,
            icon: Bath,
            color: "text-blue-600",
            bg: "bg-blue-50"
        },
        {
            title: profile.role === 'admin' ? "Total Capacity" : "My Fleet",
            value: `${totalMachines} Total`,
            change: `${offlineMachines} Offline`,
            positive: offlineMachines === 0,
            icon: Monitor,
            color: "text-orange-600",
            bg: "bg-orange-50"
        },
        {
            title: "Credits Balance",
            value: (profile.credits_available ?? 0).toString(),
            change: `Reserved: ${profile.credits_reserved ?? 0}`,
            positive: true,
            icon: CreditCard,
            color: "text-purple-600",
            bg: "bg-purple-50"
        }
    ].filter(s => !s.hidden);

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-teal-600 rounded-3xl flex items-center justify-center shadow-lg shadow-teal-600/20">
                        <Bath className="text-white w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Welcome, {profile.full_name?.split(" ")[0]}!</h1>
                        <div className="flex items-center gap-2 mt-1">
                            <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100 rounded-full font-bold px-3 py-0.5 text-[10px] uppercase tracking-wider border-none">
                                {profile.role}
                            </Badge>

                        </div>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Link href="/dashboard/settings">
                        <Button variant="outline" size="lg" className="rounded-2xl border-slate-200 font-bold px-6 shadow-sm">
                            Settings
                        </Button>
                    </Link>
                    {profile.role === 'admin' && (
                        <Link href="/dashboard/admin/machines">
                            <Button className="bg-slate-900 hover:bg-black text-white rounded-2xl h-12 px-6 font-bold shadow-lg">
                                Global Fleet
                            </Button>
                        </Link>
                    )}
                </div>
            </div>

            {/* Main Content Area */}
            <div className="grid lg:grid-cols-12 gap-8">
                {/* 1. Machine List (Priority 1) */}
                <div className="lg:col-span-8 space-y-6">
                    <div className="flex items-center justify-between px-2">
                        <h3 className="text-xl font-black text-slate-900 tracking-tight">Active & Recent Machines</h3>
                        <Link href={profile.role === 'admin' ? "/dashboard/admin/machines" : "/dashboard/owner/machines"}>
                            <Button variant="ghost" className="text-teal-600 font-bold hover:bg-teal-50 rounded-xl">View Portfolio</Button>
                        </Link>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                        {machines.length === 0 ? (
                            <div className="col-span-full bg-white p-12 rounded-[2.5rem] text-center border border-dashed border-slate-200">
                                <Monitor className="w-16 h-16 mx-auto mb-4 text-slate-200" />
                                <p className="text-slate-500 font-medium">No units found under your supervision.</p>
                            </div>
                        ) : (
                            machines.slice(0, 6).map((machine) => {
                                const isActive = machine.active_until && machine.active_until > now;
                                const diffMs = machine.active_until ? new Date(machine.active_until).getTime() - new Date().getTime() : 0;
                                const diffMins = Math.max(0, Math.floor(diffMs / 60000));
                                const isOnline = machine.heartbeatStatus === "online";

                                return (
                                    <Card key={machine.id} className="border-none shadow-sm rounded-[2.5rem] overflow-hidden group hover:shadow-xl hover:-translate-y-1 transition-all duration-300 bg-white">
                                        <CardContent className="p-8">
                                            <div className="flex items-start justify-between mb-6">
                                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner ${isOnline ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-300'}`}>
                                                    <Monitor className="w-7 h-7" />
                                                </div>
                                                <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${isActive ? 'bg-green-100 text-green-700 animate-pulse' : (isOnline ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500')}`}>
                                                    {isActive ? 'Washing' : (isOnline ? 'Idle' : 'Offline')}
                                                </div>
                                            </div>

                                            <div className="space-y-1">
                                                <h4 className="text-xl font-black text-slate-900">{machine.name}</h4>
                                                <p className="text-xs text-slate-500 font-medium uppercase tracking-tight">
                                                    {isOnline ? '● System Online' : '○ System Offline'}
                                                </p>
                                            </div>

                                            <div className="pt-6 mt-6 border-t border-slate-50 flex items-center justify-between">
                                                <div className="text-left">
                                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Availability</p>
                                                    <p className={`font-bold ${isOnline ? 'text-slate-900' : 'text-red-500'}`}>
                                                        {isActive ? `${diffMins}m Left` : (isOnline ? 'Available' : 'Unavailable')}
                                                    </p>
                                                </div>
                                                <Link href={profile.role === 'admin' ? `/dashboard/admin/machines` : `/dashboard/owner/machines`}>
                                                    <Button size="sm" variant="outline" className="rounded-xl border-slate-100 text-xs font-bold">Manage</Button>
                                                </Link>
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* 2. Enhanced Activity Feed (Granular Data) */}
                <div className="lg:col-span-4 space-y-6">
                    <h3 className="text-xl font-black text-slate-900 tracking-tight px-2">Recent Activity</h3>
                    <Card className="border-none shadow-sm rounded-[2.5rem] bg-white h-full max-h-[600px] overflow-hidden">
                        <CardHeader className="p-8 pb-4">
                            <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-400">Live Granular Logs</CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 pt-4 overflow-y-auto max-h-[500px]">
                            <div className="space-y-8">
                                {logs.length === 0 ? (
                                    <div className="text-center py-20 text-slate-300 text-sm italic">
                                        No activity recorded yet.
                                    </div>
                                ) : (
                                    logs.map((log) => {
                                        const date = new Date(log.created_at);
                                        const startTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                        // Mock end time for display purposes (usually 15m later)
                                        const endTime = new Date(date.getTime() + 15 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                                        return (
                                            <div key={log.id} className="relative pl-6 border-l-2 border-slate-50 pb-2 last:pb-0">
                                                <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-4 border-white shadow-sm ${log.action_type === 'SELF_SERVE' ? 'bg-teal-500' :
                                                    log.action_type === 'MANUAL_OVERRIDE' ? 'bg-orange-500' :
                                                        'bg-blue-500'
                                                    }`} />

                                                <div className="space-y-1">
                                                    <p className="text-sm font-black text-slate-900 leading-tight">
                                                        {log.action_type === 'SELF_SERVE' ? `Self-Wash: ${log.machines?.name}` :
                                                            log.action_type === 'MANUAL_OVERRIDE' ? `Override: ${log.machines?.name}` :
                                                                `Service: ${log.machines?.name}`}
                                                    </p>
                                                    <p className="text-xs font-bold text-teal-600">
                                                        {log.actor?.email || (log.metadata as any)?.email || 'System Guest'}
                                                    </p>
                                                    <div className="flex items-center gap-3 pt-1">
                                                        <div className="flex flex-col">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Start Time</span>
                                                            <span className="text-xs font-black text-slate-600">{startTime}</span>
                                                        </div>
                                                        <div className="w-px h-6 bg-slate-100 mx-1" />
                                                        <div className="flex flex-col">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">End Time</span>
                                                            <span className="text-xs font-black text-slate-600">{endTime}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
