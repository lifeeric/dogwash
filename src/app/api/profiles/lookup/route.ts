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
        const { email } = await request.json();

        // 1. Verify Caller Authentication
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

        // 2. Fetch requester profile to ensure they are Owner or Admin
        const { data: requesterProfile } = await supabaseAdmin
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        if (!requesterProfile || (requesterProfile.role !== 'owner' && requesterProfile.role !== 'admin')) {
            return NextResponse.json({ error: "Forbidden: Only Owners can lookup users." }, { status: 403 });
        }

        // 3. Lookup Target User (Bypassing RLS)
        const { data: targetUser, error } = await supabaseAdmin
            .from("profiles")
            .select("id, full_name, email, role")
            .eq("email", email)
            .single();

        if (error || !targetUser) {
            return NextResponse.json({ error: "User not found. Ensure they have signed up." }, { status: 404 });
        }

        return NextResponse.json({ user: targetUser });

    } catch (error: unknown) {
        console.error("Profile Lookup Error:", error);
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
