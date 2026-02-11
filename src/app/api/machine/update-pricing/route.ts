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
        const { machineId, priceSelfServe, priceService } = await request.json();

        if (!machineId) {
            return NextResponse.json({ error: "Machine ID is required" }, { status: 400 });
        }

        // 1. Authenticate & Verify Ownership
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
                        } catch { }
                    },
                },
            }
        )

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Verify user is owner or admin
        const { data: profile } = await supabaseAdmin
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        if (!profile || !['admin', 'owner'].includes(profile.role)) {
            return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
        }

        // Verify machine ownership (if not admin)
        if (profile.role === 'owner') {
            const { data: machine } = await supabaseAdmin
                .from("machines")
                .select("owner_id")
                .eq("id", machineId)
                .single();

            if (!machine || machine.owner_id !== user.id) {
                return NextResponse.json({ error: "You do not own this machine" }, { status: 403 });
            }
        }

        // 2. Update Pricing
        console.log(`[Pricing API] Updating machine ${machineId}: self=${priceSelfServe}, service=${priceService}`);
        const { error: updateError } = await supabaseAdmin
            .from("machines")
            .update({
                price_self_serve: Math.max(0, parseInt(priceSelfServe) || 0),
                price_service: Math.max(0, parseInt(priceService) || 0)
            })
            .eq("id", machineId);

        if (updateError) {
            console.error('[Pricing API] Update error:', updateError);
            return NextResponse.json({ error: updateError.message }, { status: 500 });
        }

        return NextResponse.json({ success: true });

    } catch (error: unknown) {
        console.error("[Pricing API] Unexpected error:", error);
        const message = error instanceof Error ? error.message : "Internal Server Error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
