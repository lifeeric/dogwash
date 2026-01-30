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
    ArrowUpRight,
    TrendingUp,
    CreditCard,
    AlertTriangle,
    Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Database } from "@/types/database.types";

type Machine = Database['public']['Tables']['machines']['Row'];
type DeviceLog = Database['public']['Tables']['device_logs']['Row'] & {
    machines: { name: string; owner_id: string | null } | null;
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
    const machines = (machinesData as Machine[] | null) || [];
    const totalMachines = machines.length;
    const activeSessions = machines.filter(m => m.active_until && m.active_until > now).length;
    const offlineMachines = machines.filter(m => m.status === "offline").length;

    // 3. Recent Activity
    let activityQuery = supabase
        .from("device_logs")
        .select(`
            *,
            machines (name, owner_id)
        `)
        .order("created_at", { ascending: false })
        .limit(5);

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
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">Welcome, {profile.full_name?.split(" ")[0]}!</h1>
                    <p className="text-slate-500 mt-1">
                        {profile.role === 'admin' ? "System overall health and performance." :
                            profile.role === 'owner' ? "Live stats for your pet wash portfolio." :
                                "Your assigned workstation terminal."}
                    </p>
                </div>
                <div className="flex gap-2">
                    <Link href="/dashboard/settings">
                        <Button variant="outline" className="rounded-xl border-slate-200">Settings</Button>
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="border-none shadow-sm rounded-[2rem] overflow-hidden group hover:shadow-md transition-shadow">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className={`${stat.bg} ${stat.color} p-3 rounded-2xl`}>
                                    <stat.icon className="w-6 h-6" />
                                </div>
                                {stat.positive ? (
                                    <div className="flex items-center text-xs font-bold text-teal-600 bg-teal-50 px-2 py-1 rounded-lg">
                                        <ArrowUpRight className="w-3 h-3 mr-1" />
                                        {stat.change}
                                    </div>
                                ) : (
                                    <div className="flex items-center text-xs font-bold text-orange-600 bg-orange-50 px-2 py-1 rounded-lg">
                                        <AlertTriangle className="w-3 h-3 mr-1" />
                                        {stat.change}
                                    </div>
                                )}
                            </div>
                            <p className="text-sm font-medium text-slate-500">{stat.title}</p>
                            <h4 className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</h4>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-2 border-none shadow-sm rounded-[2rem]">
                    <CardHeader className="flex flex-row items-center justify-between p-8 pb-0">
                        <div>
                            <CardTitle className="text-xl">Active & Recent Machines</CardTitle>
                            <CardDescription>Status for units under your supervision</CardDescription>
                        </div>
                        <Link href={profile.role === 'admin' ? "/dashboard/admin/machines" : "/dashboard/owner/machines"}>
                            <Button variant="ghost" className="text-teal-600 font-bold">View Portfolio</Button>
                        </Link>
                    </CardHeader>
                    <CardContent className="p-8">
                        <div className="space-y-6">
                            {machines.length === 0 ? (
                                <div className="text-center py-10 text-slate-400">
                                    <Monitor className="w-12 h-12 mx-auto mb-4 opacity-10" />
                                    No machines found.
                                </div>
                            ) : (
                                machines.slice(0, 3).map((machine) => {
                                    const isActive = machine.active_until && machine.active_until > now;
                                    const diffMs = machine.active_until ? new Date(machine.active_until).getTime() - new Date().getTime() : 0;
                                    const diffMins = Math.max(0, Math.floor(diffMs / 60000));

                                    return (
                                        <div key={machine.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-[1.5rem] border border-slate-100">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                                    <Monitor className={`w-6 h-6 ${machine.status === 'online' ? 'text-teal-600' : 'text-slate-300'}`} />
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-900">{machine.name}</p>
                                                    <p className="text-xs text-slate-500">
                                                        {machine.last_sync ? `Last Sync: ${new Date(machine.last_sync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Never synced'}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="flex items-center justify-end gap-2 mb-1">
                                                    <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
                                                    <span className={`text-[10px] font-bold uppercase ${isActive ? 'text-green-600' : 'text-slate-400'}`}>
                                                        {isActive ? 'Washing' : 'Idle'}
                                                    </span>
                                                </div>
                                                <p className="text-sm font-bold text-slate-900">
                                                    {isActive ? `${diffMins}m Remaining` : 'Available'}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-[2rem]">
                    <CardHeader className="p-8 pb-0">
                        <CardTitle className="text-xl">Recent Activity</CardTitle>
                        <CardDescription>Live system events</CardDescription>
                    </CardHeader>
                    <CardContent className="p-8">
                        <div className="space-y-8">
                            {logs.length === 0 ? (
                                <div className="text-center py-10 text-slate-400 text-sm">
                                    No activity recorded yet.
                                </div>
                            ) : (
                                logs.map((log) => {
                                    const timeLabel = new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                                    return (
                                        <div key={log.id} className="flex gap-4">
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${log.action_type === 'SELF_SERVE' ? 'bg-teal-50 text-teal-600' :
                                                log.action_type === 'MANUAL_OVERRIDE' ? 'bg-orange-50 text-orange-600' :
                                                    'bg-blue-50 text-blue-600'
                                                }`}>
                                                {log.action_type === 'MANUAL_OVERRIDE' ? <AlertTriangle className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-900">
                                                    {log.action_type === 'SELF_SERVE' ? `Self-Wash at ${log.machines?.name}` :
                                                        log.action_type === 'MANUAL_OVERRIDE' ? `Override used on ${log.machines?.name}` :
                                                            `Service Redemption: ${log.machines?.name}`}
                                                </p>
                                                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">
                                                    {log.action_type} • {timeLabel}
                                                </p>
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
    );
}
