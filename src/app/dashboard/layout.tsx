import { redirect } from "next/navigation";
import { getUserProfile } from "@/lib/auth-utils";
import { Sidebar } from "@/components/dashboard/sidebar";
import { TopBar } from "@/components/dashboard/top-bar";
import { Toaster } from "@/components/ui/toaster";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const profile = await getUserProfile();

    if (!profile) {
        redirect("/login");
    }

    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden">
            <Sidebar role={profile.role} />
            <div className="flex-1 flex flex-col overflow-hidden">
                <TopBar profile={profile} />
                <main className="flex-1 overflow-y-auto p-4 md:p-8">
                    {children}
                </main>
            </div>
            <Toaster />
        </div>
    );
}
