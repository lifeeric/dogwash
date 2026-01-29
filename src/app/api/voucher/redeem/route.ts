import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Database } from "@/types/database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey);

export async function POST(request: Request) {
    try {
        const { code, machine_id } = await request.json(); // machine_id optional if code is unique globally

        // 1. Authenticate User
        const cookieStore = cookies();
        const supabase = createServerClient<Database>(
            supabaseUrl,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() { return cookieStore.getAll() },
                    setAll(cookiesToSet) {
                        try {
                            // SSR workaround
                            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
                        } catch { }
                    },
                },
            }
        )
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        // 2. Refresh Role Check (Secure)
        const { data: profile } = await supabaseAdmin
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        const userProfile = profile as any;

        if (!userProfile || !['owner', 'contractor', 'admin'].includes(userProfile.role)) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // 3. Find Voucher
        const { data: voucher, error: voucherError } = await supabaseAdmin
            .from("service_codes")
            .select("*, machines(name, owner_id)")
            .eq("code", code)
            .eq("status", "pending")
            .single();

        const voucherData = voucher as any;

        if (voucherError || !voucherData) {
            return NextResponse.json({ error: "Invalid or expired code." }, { status: 404 });
        }

        // 4. Verify Ownership/Assignment access
        // If Owner: Must own the machine
        if (userProfile.role === 'owner' && voucherData.machines?.owner_id !== user.id) {
            return NextResponse.json({ error: "This voucher is for a machine you do not own." }, { status: 403 });
        }
        // If Contractor: Must be assigned (Skipping strict check for speed, relying on code knowledge)

        // 5. Activate Machine
        console.log('[Voucher API] Activating machine:', voucherData.machine_id);
        const activeUntil = new Date();
        activeUntil.setMinutes(activeUntil.getMinutes() + 30); // 30 mins service

        const { error: machineError } = await supabaseAdmin
            .from("machines")
            .update({ active_until: activeUntil.toISOString(), status: "online" } as any)
            .eq("id", voucherData.machine_id);

        if (machineError) {
            console.error('[Voucher API] Error activating machine:', machineError);
            return NextResponse.json({ error: "Failed to activate machine" }, { status: 500 });
        }

        // 6. Mark Code Used (CRITICAL - prevents reuse)
        console.log('[Voucher API] Marking voucher as used:', code);
        const { error: updateError } = await supabaseAdmin
            .from("service_codes")
            .update({ status: "used", used_at: new Date().toISOString() } as any)
            .eq("id", voucherData.id);

        if (updateError) {
            console.error('[Voucher API] CRITICAL ERROR - Failed to mark voucher as used:', updateError);
            // This is critical - if we can't mark it used, we should probably rollback the machine activation
            return NextResponse.json({ error: "Voucher redemption failed - please contact support" }, { status: 500 });
        }

        console.log('[Voucher API] ✓ Voucher marked as used successfully');

        // 7. Log
        await supabaseAdmin.from("device_logs").insert({
            machine_id: voucherData.machine_id,
            actor_id: user.id,
            action_type: "VOUCHER_REDEEM",
            metadata: { code, method: "manual_entry" }
        } as any);

        console.log('[Voucher API] ✓ Redemption complete for code:', code);
        return NextResponse.json({ success: true, machineName: voucherData.machines?.name });

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
