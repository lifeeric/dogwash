import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { Database } from "@/types/database.types";

// We use the direct client here because this is a machine-to-machine API
// that uses custom header authentication, not Supabase auth sessions.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

export async function GET(request: Request) {
    const deviceKey = request.headers.get("x-device-key");

    if (!deviceKey) {
        return NextResponse.json({ authorized: false, error: "Missing API Key" }, { status: 401 });
    }

    // 1. Validate the device key
    const { data: keyRecord, error: keyError } = await supabase
        .from("device_keys")
        .select("machine_id")
        .eq("key_value", deviceKey)
        .is("revoked_at", null)
        .single();

    if (keyError || !keyRecord) {
        return NextResponse.json({ authorized: false, error: "Invalid or Revoked API Key" }, { status: 401 });
    }

    // 2. Fetch machine status
    const { data: machine, error: machineError } = await supabase
        .from("machines")
        .select("active_until, status")
        .eq("id", keyRecord.machine_id)
        .single();

    if (machineError || !machine) {
        return NextResponse.json({ authorized: false, error: "Machine record not found" }, { status: 404 });
    }

    // 3. Mark machine as online and update last_sync
    await supabase
        .from("machines")
        .update({ status: "online", last_sync: new Date().toISOString() })
        .eq("id", keyRecord.machine_id);

    // 4. Return the activation status
    // active_until is a timestamp, we convert to Unix for easier ESP32 parsing
    const activeUntilUnix = machine.active_until
        ? Math.floor(new Date(machine.active_until).getTime() / 1000)
        : 0;

    return NextResponse.json({
        authorized: true,
        machine_id: keyRecord.machine_id,
        active_until: activeUntilUnix,
        server_time: Math.floor(Date.now() / 1000)
    });
}
