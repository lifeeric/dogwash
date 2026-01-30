import { redirect } from "next/navigation";
import { getUserProfile } from "@/lib/auth-utils";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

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
        <DashboardShell role={profile.role} profile={profile}>
            {children}
        </DashboardShell>
    );
}
