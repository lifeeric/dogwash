import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Database } from "@/types/database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey);

type RedeemRequest = {
    code?: string;
    machineId?: string;
};

type ProfileRole = Database["public"]["Tables"]["profiles"]["Row"]["role"];
type MachineUpdate = Database["public"]["Tables"]["machines"]["Update"];
type ServiceCodeUpdate = Database["public"]["Tables"]["service_codes"]["Update"];
type DeviceLogInsert = Database["public"]["Tables"]["device_logs"]["Insert"];

type VoucherWithMachine = Database["public"]["Tables"]["service_codes"]["Row"] & {
    machines: { name: string | null; owner_id: string | null } | null;
};

export async function POST(request: Request) {
    try {
        const { code, machineId } = (await request.json()) as RedeemRequest;
        console.log('[Voucher API] Redemption attempt:', { code, machineId });

        if (!code) {
            return NextResponse.json({ error: "Voucher code is required." }, { status: 400 });
        }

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

        const userProfile = profile as { role: ProfileRole } | null;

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

        const voucherData = voucher as VoucherWithMachine | null;

        if (voucherError || !voucherData) {
            console.error('[Voucher API] Code not found or not pending:', code);
            return NextResponse.json({ error: "Invalid or expired code." }, { status: 404 });
        }

        // 3.1 Verify Machine Match (New Restriction)
        if (machineId && voucherData.machine_id !== machineId) {
            console.warn('[Voucher API] Machine mismatch:', { requested: machineId, actual: voucherData.machine_id });
            return NextResponse.json({ error: "This voucher is for a different machine." }, { status: 400 });
        }
        console.log('[Voucher API] Activating machine:', voucherData.machine_id);
        const activeUntil = new Date();
        activeUntil.setMinutes(activeUntil.getMinutes() + 30); // 30 mins service

        const machineUpdate: MachineUpdate = { active_until: activeUntil.toISOString(), status: "online" };
        const { error: machineError } = await supabaseAdmin
            .from("machines")
            .update(machineUpdate)
            .eq("id", voucherData.machine_id);

        if (machineError) {
            console.error('[Voucher API] Error activating machine:', machineError);
            return NextResponse.json({ error: "Failed to activate machine" }, { status: 500 });
        }

        // 6. Mark Code Used (CRITICAL - prevents reuse)
        console.log('[Voucher API] Marking voucher as used:', code);
        const voucherUpdate: ServiceCodeUpdate = { status: "used", used_at: new Date().toISOString() };
        const { error: updateError } = await supabaseAdmin
            .from("service_codes")
            .update(voucherUpdate)
            .eq("id", voucherData.id);

        if (updateError) {
            console.error('[Voucher API] CRITICAL ERROR - Failed to mark voucher as used:', updateError);
            // This is critical - if we can't mark it used, we should probably rollback the machine activation
            return NextResponse.json({ error: "Voucher redemption failed - please contact support" }, { status: 500 });
        }

        console.log('[Voucher API] ✓ Voucher marked as used successfully');

        // 7. Log
        const logInsert: DeviceLogInsert = {
            machine_id: voucherData.machine_id,
            actor_id: user.id,
            action_type: "VOUCHER_REDEEM",
            metadata: { code, method: "manual_entry" }
        };
        await supabaseAdmin.from("device_logs").insert(logInsert);

        console.log('[Voucher API] ✓ Redemption complete for code:', code);
        return NextResponse.json({ success: true, machineName: voucherData.machines?.name });

    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
