import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
    const supabase = createClient();

    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Verify role (Admin, Owner, Contractor)
        const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        if (!profile || !['admin', 'owner', 'contractor'].includes(profile.role)) {
            return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
        }

        const { machineId, action, customerEmail } = await request.json();

        if (!machineId || !['START', 'STOP'].includes(action)) {
            return NextResponse.json({ error: "Invalid request parameters" }, { status: 400 });
        }

        // 1. Update Machine Status
        // For START, we set active_until to 15m from now
        // For STOP, we set active_until to null
        const activeUntil = action === 'START' ? new Date(Date.now() + 15 * 60000).toISOString() : null;

        const { error: updateError } = await supabase
            .from("machines")
            .update({
                active_until: activeUntil,
                status: action === 'START' ? 'online' : 'online' // Keep online, just change active status
            })
            .eq("id", machineId);

        if (updateError) {
            console.error("[Override API] Update error:", updateError);
            return NextResponse.json({ error: updateError.message }, { status: 500 });
        }

        // 2. Attribution: Find customer if email provided
        let payerId: string | null = null;
        if (customerEmail) {
            const { data: customer } = await supabase
                .from("profiles")
                .select("id")
                .eq("email", customerEmail)
                .maybeSingle();

            if (customer) {
                payerId = customer.id;
            }
        }

        // 3. Record Log
        const { error: logError } = await supabase
            .from("device_logs")
            .insert({
                machine_id: machineId,
                actor_id: user.id,
                payer_id: payerId,
                action_type: 'MANUAL_OVERRIDE',
                metadata: {
                    override_action: action,
                    timestamp: new Date().toISOString(),
                    attributed_email: customerEmail || null
                }
            });

        if (logError) {
            console.error("[Override API] Log error:", logError);
            // Non-blocking but log it
        }

        return NextResponse.json({
            success: true,
            active_until: activeUntil,
            message: `Machine ${action === 'START' ? 'activated' : 'deactivated'} successfully.`
        });

    } catch (error: unknown) {
        console.error("[Override API] Unexpected error:", error);
        const message = error instanceof Error ? error.message : "Internal Server Error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
