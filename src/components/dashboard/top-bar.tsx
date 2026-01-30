"use client";

import Link from "next/link";
import {
    Search,
    Menu,
    ChevronDown,
    User,
    Settings,
    LogOut
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Database } from "@/types/database.types";

interface TopBarProps {
    profile: Database["public"]["Tables"]["profiles"]["Row"] | null;
    onMenuClick?: () => void;
}

export function TopBar({ profile, onMenuClick }: TopBarProps) {
    const supabase = createClient();
    const router = useRouter();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/");
        router.refresh();
    };

    return (
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-8 z-40">
            <div className="flex items-center gap-4 flex-1">
                <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    className="lg:hidden"
                    onClick={onMenuClick}
                    aria-label="Open menu"
                >
                    <Menu className="w-5 h-5" />
                </Button>
                <div className="relative max-w-md w-full hidden md:block">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                        placeholder="Search machines, users, logs..."
                        className="pl-10 bg-slate-50 border-none rounded-xl h-10 w-full"
                    />
                </div>
            </div>

            <div className="flex items-center gap-2 md:gap-4">
                {/* <Button variant="ghost" size="icon" className="relative text-slate-500 rounded-xl hover:bg-slate-50">
                    <Bell className="w-5 h-5" />
                    <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
                </Button> */}

                <div className="h-8 w-[1px] bg-slate-200 mx-2 hidden md:block" />

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="flex items-center gap-3 pl-2 h-auto hover:bg-slate-50 rounded-2xl py-1 px-2 transition-all">
                            <div className="text-right hidden sm:block">
                                <p className="text-sm font-bold text-slate-900 leading-none">{profile?.full_name}</p>
                                <p className="text-[10px] font-bold text-teal-600 uppercase tracking-wider mt-1">{profile?.role}</p>
                            </div>
                            <Avatar className="h-9 w-9 rounded-xl border border-slate-200">
                                <AvatarImage src={profile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.id}`} />
                                <AvatarFallback className="bg-teal-100 text-teal-700 font-bold">
                                    {profile?.full_name?.charAt(0) || "U"}
                                </AvatarFallback>
                            </Avatar>
                            <ChevronDown className="w-4 h-4 text-slate-400 ml-1" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56 rounded-2xl mt-2 mr-4 shadow-xl border-slate-100 p-2" align="end">
                        <DropdownMenuLabel className="px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-widest">My Account</DropdownMenuLabel>
                        <DropdownMenuSeparator className="bg-slate-50" />
                        <DropdownMenuItem asChild className="rounded-xl px-3 py-2.5 cursor-pointer focus:bg-slate-50 focus:text-slate-900 gap-3">
                            <Link href="/dashboard/profile" className="flex items-center gap-3 w-full">
                                <User className="w-4 h-4" />
                                Profile
                            </Link>
                        </DropdownMenuItem>
                        {profile?.role === 'owner' && (
                            <DropdownMenuItem asChild className="rounded-xl px-3 py-2.5 cursor-pointer focus:bg-slate-50 focus:text-slate-900 gap-3">
                                {/* <Link href="/dashboard/owner/subscription" className="flex items-center gap-3 w-full">
                                    <CreditCard className="w-4 h-4" />
                                    Subscription
                                </Link> */}
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem asChild className="rounded-xl px-3 py-2.5 cursor-pointer focus:bg-slate-50 focus:text-slate-900 gap-3">
                            <Link href="/dashboard/settings" className="flex items-center gap-3 w-full">
                                <Settings className="w-4 h-4" />
                                Settings
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-slate-50" />
                        <DropdownMenuItem
                            onClick={handleLogout}
                            className="rounded-xl px-3 py-2.5 cursor-pointer focus:bg-red-50 text-red-600 focus:text-red-700 gap-3"
                        >
                            <LogOut className="w-4 h-4" />
                            Log Out
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}
