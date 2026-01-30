"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Bath,
    LayoutDashboard,
    Monitor,
    History,
    Users,
    Settings,
    BarChart3,
    LogOut,
    Key,
    User
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

interface SidebarProps {
    role: "admin" | "owner" | "contractor" | "customer";
    mobile?: boolean;
    onNavigate?: () => void;
    className?: string;
}

export function Sidebar({ role, mobile = false, onNavigate, className }: SidebarProps) {
    const pathname = usePathname();
    const supabase = createClient();
    const router = useRouter();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/");
        router.refresh();
    };

    const menuItems = [
        {
            title: "Dashboard",
            icon: LayoutDashboard,
            href: "/dashboard",
            roles: ["admin", "owner", "contractor"],
        },
        {
            title: "Fleet Management",
            icon: Monitor,
            href: "/dashboard/admin/machines",
            roles: ["admin"],
        },
        {
            title: "My Machines",
            icon: Monitor,
            href: "/dashboard/owner/machines",
            roles: ["owner"],
        },
        {
            title: "Active Units",
            icon: Bath,
            href: "/dashboard/contractor/machines",
            roles: ["contractor"],
        },
        {
            title: "Revenue",
            icon: BarChart3,
            href: "/dashboard/revenue",
            roles: ["admin", "owner"],
        },
        {
            title: "Users",
            icon: Users,
            href: "/dashboard/admin/users",
            roles: ["admin"],
        },
        {
            title: "Audit Logs",
            icon: History,
            href: "/dashboard/admin/logs",
            roles: ["admin"],
        },
        {
            title: "Device Keys",
            icon: Key,
            href: "/dashboard/admin/machines",
            roles: ["admin"],
        },
        {
            title: "Profile",
            icon: User,
            href: "/dashboard/profile",
            roles: ["admin", "owner", "contractor"],
        },
        // {
        //     title: "Subscription",
        //     icon: CreditCard,
        //     href: "/dashboard/owner/subscription",
        //     roles: ["owner"],
        // },
        {
            title: "Settings",
            icon: Settings,
            href: "/dashboard/settings",
            roles: ["admin", "owner", "contractor"],
        },
    ];

    const filteredItems = menuItems.filter((item) => item.roles.includes(role));

    return (
        <aside
            className={cn(
                mobile
                    ? "w-72 max-w-[80vw] bg-slate-900 text-slate-300 flex flex-col"
                    : "w-64 bg-slate-900 text-slate-300 flex flex-col hidden lg:flex",
                className
            )}
        >
            <div className="p-6">
                <Link href="/dashboard" className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center shadow-lg shadow-teal-600/20">
                        <Bath className="text-white w-6 h-6" />
                    </div>
                    <span className="text-xl font-bold tracking-tight text-white">PetScrub</span>
                </Link>
            </div>

            <nav className="flex-1 px-4 space-y-2 mt-4">
                {filteredItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavigate}
                            className={cn(
                                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
                                isActive
                                    ? "bg-teal-600/10 text-teal-500 font-semibold"
                                    : "hover:bg-slate-800 hover:text-white"
                            )}
                        >
                            <item.icon className={cn(
                                "w-5 h-5",
                                isActive ? "text-teal-500" : "text-slate-400 group-hover:text-white"
                            )} />
                            {item.title}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-slate-800">
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-3 w-full rounded-xl hover:bg-red-500/10 hover:text-red-500 transition-all duration-200 text-slate-400"
                >
                    <LogOut className="w-5 h-5" />
                    Log Out
                </button>
            </div>
        </aside>
    );
}
