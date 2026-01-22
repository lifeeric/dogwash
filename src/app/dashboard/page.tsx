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
    ArrowDownRight,
    TrendingUp,
    CreditCard,
    History,
    AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function DashboardPage() {
    const profile = await getUserProfile();

    if (!profile) {
        redirect("/login");
    }

    // Common stats for the overview
    const stats = [
        {
            title: "Total Revenue (Today)",
            value: "$1,245.00",
            change: "+12.5%",
            positive: true,
            icon: TrendingUp,
            color: "text-teal-600",
            bg: "bg-teal-50"
        },
        {
            title: "Active Sessions",
            value: "8 Units",
            change: "4 waiting",
            positive: true,
            icon: Bath,
            color: "text-blue-600",
            bg: "bg-blue-50"
        },
        {
            title: "Credits Balance",
            value: profile.credits_available.toString(),
            change: `Reserved: ${profile.credits_reserved}`,
            positive: true,
            icon: CreditCard,
            color: "text-purple-600",
            bg: "bg-purple-50"
        },
        {
            title: "Fleet Status",
            value: "95%",
            change: "2 Offline",
            positive: false,
            icon: Monitor,
            color: "text-orange-600",
            bg: "bg-orange-50"
        }
    ];

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-extrabold text-slate-900">Welcome, {profile.full_name?.split(" ")[0]}!</h1>
                <p className="text-slate-500 mt-1">Here's what's happening with PetScrub today.</p>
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
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-xl">Active Machines</CardTitle>
                            <CardDescription>Real-time machine status across your fleet</CardDescription>
                        </div>
                        <Button variant="ghost" className="text-teal-600 font-bold">View All</Button>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-6">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-[1.5rem] border border-slate-100">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                            <Monitor className="text-slate-400 w-6 h-6" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-900">Unit #{i}04 - Broadway</p>
                                            <p className="text-xs text-slate-500">Last Sync: 2m ago</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="flex items-center justify-end gap-2 mb-1">
                                            <span className="w-2 h-2 bg-green-500 rounded-full" />
                                            <span className="text-[10px] font-bold text-green-600 uppercase">Active</span>
                                        </div>
                                        <p className="text-sm font-bold text-slate-900">14m Remaining</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-[2rem]">
                    <CardHeader>
                        <CardTitle className="text-xl">Recent Activity</CardTitle>
                        <CardDescription>Latest logs and payments</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-8">
                            {[
                                { type: "Payment", text: "Stripe Payment received", time: "5m ago", color: "text-teal-600", bg: "bg-teal-50" },
                                { type: "Session", text: "Unit #104 activated via QR", time: "12m ago", color: "text-blue-600", bg: "bg-blue-50" },
                                { type: "Override", text: "Manual Start by Groomer Alex", time: "45m ago", color: "text-orange-600", bg: "bg-orange-50" },
                                { type: "Voucher", text: "Service Code 882910 redeemed", time: "1h ago", color: "text-purple-600", bg: "bg-purple-50" }
                            ].map((log, i) => (
                                <div key={i} className="flex gap-4">
                                    <div className={`${log.bg} ${log.color} w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0`}>
                                        <History className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-slate-900">{log.text}</p>
                                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">{log.type} • {log.time}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
