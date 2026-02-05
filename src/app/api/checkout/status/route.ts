import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { Database } from "@/types/database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Initialize Supabase client with Service Role Key to bypass RLS
const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey);

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const sessionId = searchParams.get("session_id");

        if (!sessionId) {
            return NextResponse.json({ error: "Missing session_id" }, { status: 400 });
        }

        console.log(`[Status API] Checking status for session: ${sessionId}`);

        // 1. Find the transaction
        // Using any because generated types are currently out of sync with migration 010
        const { data: transaction, error: transError } = await (supabaseAdmin
            .from("transactions")
            .select("machine_id, payer_id, owner_id")
            .eq("stripe_session_id", sessionId)
            .maybeSingle() as any);

        if (transError) {
            console.error("[Status API] Transaction error:", transError);
            return NextResponse.json({ error: transError.message }, { status: 500 });
        }

        if (!transaction) {
            console.log("[Status API] Transaction not found yet.");
            return NextResponse.json({ loading: true });
        }

        console.log("[Status API] Transaction found:", transaction);

        // 2. Find the service code
        // We look for a pending code for this machine and either the payer_id or the owner_id (for guests)
        const creatorId = transaction.payer_id ?? transaction.owner_id;

        if (!creatorId) {
            console.error("[Status API] Missing creator identity in transaction");
            return NextResponse.json({ error: "Invalid transaction data" }, { status: 500 });
        }

        const { data: serviceCode, error: codeError } = await supabaseAdmin
            .from("service_codes")
            .select("code")
            .eq("machine_id", transaction.machine_id)
            .eq("creator_id", creatorId)
            .eq("status", "pending")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (codeError) {
            console.error("[Status API] Service code error:", codeError);
            return NextResponse.json({ error: codeError.message }, { status: 500 });
        }

        if (!serviceCode) {
            console.log("[Status API] Service code not found yet.");
            return NextResponse.json({ loading: true });
        }

        console.log("[Status API] ✓ Service code found:", serviceCode.code);
        return NextResponse.json({ loading: false, voucherCode: serviceCode.code });

    } catch (error: unknown) {
        console.error("[Status API] Unexpected error:", error);
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
