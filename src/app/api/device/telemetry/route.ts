import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { Database } from "@/types/database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

export async function POST(request: Request) {
    try {
        const deviceKey = request.headers.get("x-device-key");
        const { soap_level } = await request.json();

        if (!deviceKey) {
            return NextResponse.json({ error: "Missing API Key" }, { status: 401 });
        }

        // 1. Validate the device key
        const { data: keyRecord, error: keyError } = await supabase
            .from("device_keys")
            .select("machine_id")
            .eq("key_value", deviceKey)
            .is("revoked_at", null)
            .single();

        if (keyError || !keyRecord) {
            return NextResponse.json({ error: "Invalid or Revoked API Key" }, { status: 401 });
        }

        // 2. Update machine telemetry
        const { error: updateError } = await supabase
            .from("machines")
            .update({
                soap_level: soap_level,
                last_sync: new Date().toISOString()
            } as any)
            .eq("id", keyRecord.machine_id);

        if (updateError) {
            return NextResponse.json({ error: updateError.message }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
