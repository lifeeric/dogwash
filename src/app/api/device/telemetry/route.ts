import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { Database } from "@/types/database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

type TelemetryRequest = {
    soap_level?: number;
};

type MachineUpdate = Database["public"]["Tables"]["machines"]["Update"];
type DeviceKeyLookup = Pick<Database["public"]["Tables"]["device_keys"]["Row"], "machine_id">;

export async function POST(request: Request) {
    try {
        const deviceKey = request.headers.get("x-device-key");
        const { soap_level } = (await request.json()) as TelemetryRequest;

        if (!deviceKey) {
            return NextResponse.json({ error: "Missing API Key" }, { status: 401 });
        }

        if (typeof soap_level !== "number") {
            return NextResponse.json({ error: "Invalid soap level" }, { status: 400 });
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
        const updatePayload: MachineUpdate = {
            soap_level,
            last_sync: new Date().toISOString()
        };

        const { error: updateError } = await supabase
            .from("machines")
            .update(updatePayload)
            .eq("id", (keyRecord as DeviceKeyLookup).machine_id);

        if (updateError) {
            return NextResponse.json({ error: updateError.message }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
