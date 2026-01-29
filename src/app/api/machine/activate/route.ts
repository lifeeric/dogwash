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
        const { machine_id } = await request.json();

        // 1. Get current user
        const cookieStore = cookies();
        const supabase = createServerClient<Database>(
            supabaseUrl,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() { return cookieStore.getAll() },
                    setAll(cookiesToSet) {
                        try {
                            cookiesToSet.forEach(({ name, value, options }) =>
                                cookieStore.set(name, value, options)
                            )
                        } catch { /* SSR workaround */ }
                    },
                },
            }
        )

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // 2. Fetch profile to check credits
        const { data: profile, error: profileError } = await supabaseAdmin
            .from("profiles")
            .select("credits_available")
            .eq("id", user.id)
            .single();

        if (profileError || !profile || (profile.credits_available || 0) <= 0) {
            return NextResponse.json({ error: "No credits available" }, { status: 403 });
        }

        // 3. Atomically consume credit and activate machine
        // We do this in a single "RPC" or sequential updates for now in this v1

        // A. Consume credit
        const { error: consumeError } = await supabaseAdmin
            .from("profiles")
            .update({ credits_available: profile.credits_available - 1 } as any)
            .eq("id", user.id);

        if (consumeError) throw new Error("Failed to consume credit");

        // B. Activate machine (15 mins)
        const activeUntil = new Date();
        activeUntil.setMinutes(activeUntil.getMinutes() + 15);

        const { error: activateError } = await supabaseAdmin
            .from("machines")
            .update({
                active_until: activeUntil.toISOString(),
                status: "online"
            } as any)
            .eq("id", machine_id);

        if (activateError) throw new Error("Failed to activate machine");

        // C. Log the activation
        await supabaseAdmin.from("device_logs").insert({
            machine_id,
            actor_id: user.id,
            payer_id: user.id,
            action_type: "SELF_SERVE",
            metadata: { method: "stored_credit" }
        } as any);

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error("Activation Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
