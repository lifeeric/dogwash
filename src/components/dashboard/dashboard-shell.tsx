"use client";

import { useState } from "react";
import { Sidebar } from "@/components/dashboard/sidebar";
import { TopBar } from "@/components/dashboard/top-bar";
import { Toaster } from "@/components/ui/toaster";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Database } from "@/types/database.types";

type Role = Database["public"]["Tables"]["profiles"]["Row"]["role"];

interface DashboardShellProps {
    role: Role;
    profile: Database["public"]["Tables"]["profiles"]["Row"];
    children: React.ReactNode;
}

export function DashboardShell({ role, profile, children }: DashboardShellProps) {
    const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden">
            <Sidebar role={role} />
            <div className="flex-1 flex flex-col overflow-hidden">
                <TopBar profile={profile} onMenuClick={() => setIsMobileNavOpen(true)} />
                <main className="flex-1 overflow-y-auto p-4 md:p-8">
                    {children}
                </main>
            </div>
            <Dialog open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
                <DialogContent className="left-0 top-0 h-full w-72 max-w-[80vw] translate-x-0 translate-y-0 rounded-none p-0">
                    <Sidebar
                        role={role}
                        mobile
                        onNavigate={() => setIsMobileNavOpen(false)}
                        className="h-full"
                    />
                </DialogContent>
            </Dialog>
            <Toaster />
        </div>
    );
}
