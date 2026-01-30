import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { Database } from "@/types/database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

type DeviceKeyRecord = {
    machine_id: string;
    revoked_at: string | null;
};

type MachineStatus = Pick<Database["public"]["Tables"]["machines"]["Row"], "active_until" | "status">;
type MachineUpdate = Database["public"]["Tables"]["machines"]["Update"];

export async function GET(request: Request) {
    const deviceKey = request.headers.get("x-device-key") || request.headers.get("X-Device-Key");

    if (!deviceKey) {
        return NextResponse.json({ authorized: false, error: "Missing API Key" }, { status: 401 });
    }

    // 1. Validate the device key
    const { data, error: keyError } = await supabase
        .from("device_keys")
        .select("machine_id, revoked_at")
        .eq("key_value", deviceKey)
        .single();

    const keyRecord = data as DeviceKeyRecord | null;

    if (keyError || !keyRecord) {
        return NextResponse.json({ authorized: false, error: "Invalid API Key" }, { status: 401 });
    }


    // 2. Fetch machine status
    const { data: machine, error: machineError } = await supabase
        .from("machines")
        .select("active_until, status")
        .eq("id", keyRecord.machine_id)
        .single();

    const machineStatus = machine as MachineStatus | null;

    if (machineError || !machineStatus) {
        return NextResponse.json({ authorized: false, error: "Machine record not found" }, { status: 404 });
    }

    // 3. Mark machine as online and update last_sync
    const updatePayload: MachineUpdate = { status: "online", last_sync: new Date().toISOString() };
    await supabase
        .from("machines")
        .update(updatePayload)
        .eq("id", keyRecord.machine_id);

    // 4. Return the activation status
    const activeUntilUnix = machineStatus.active_until
        ? Math.floor(new Date(machineStatus.active_until).getTime() / 1000)
        : 0;

    return NextResponse.json({
        authorized: true,
        machine_id: keyRecord.machine_id,
        active_until: activeUntilUnix,
        server_time: Math.floor(Date.now() / 1000)
    });
}
