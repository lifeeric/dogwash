import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
    const supabase = createClient();

    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Verify Admin role
        const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        if (!profile || profile.role !== 'admin') {
            return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
        }

        const { machineId, contractorId, action } = await request.json();

        if (!machineId || !contractorId || !['ASSIGN', 'UNASSIGN'].includes(action)) {
            return NextResponse.json({ error: "Invalid request parameters" }, { status: 400 });
        }

        if (action === 'ASSIGN') {
            const { error: assignError } = await supabase
                .from("machine_assignments")
                .upsert({
                    machine_id: machineId,
                    user_id: contractorId
                }, { onConflict: 'machine_id,user_id' });

            if (assignError) {
                console.error("[Assign API] Error:", assignError);
                return NextResponse.json({ error: assignError.message }, { status: 500 });
            }
        } else {
            const { error: unassignError } = await supabase
                .from("machine_assignments")
                .delete()
                .eq("machine_id", machineId)
                .eq("user_id", contractorId);

            if (unassignError) {
                console.error("[Unassign API] Error:", unassignError);
                return NextResponse.json({ error: unassignError.message }, { status: 500 });
            }
        }

        return NextResponse.json({ success: true });

    } catch (error: unknown) {
        console.error("[Assign API] Unexpected error:", error);
        const message = error instanceof Error ? error.message : "Internal Server Error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
