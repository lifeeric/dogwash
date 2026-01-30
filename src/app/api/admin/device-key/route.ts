import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { Database } from "@/types/database.types";

type DeviceKeyRow = Database["public"]["Tables"]["device_keys"]["Row"];
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type DeviceKeyCreateRequest = {
    machineId?: string;
};

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const machineId = searchParams.get('machineId');

        if (!machineId) {
            return NextResponse.json({ error: 'Machine ID is required' }, { status: 400 });
        }

        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Check if user is admin
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        const profileRow = profile as Pick<ProfileRow, "role"> | null;
        if (!profileRow || profileRow.role !== 'admin') {
            return NextResponse.json({ error: 'Only admins can manage keys' }, { status: 403 });
        }

        const { data: keyData, error } = await supabase
            .from('device_keys')
            .select('key_value')
            .eq('machine_id', machineId)
            .is('revoked_at', null)
            .single();

        if (error) {
            return NextResponse.json({ error: 'No active key found' }, { status: 404 });
        }

        const keyRow = keyData as Pick<DeviceKeyRow, "key_value"> | null;
        return NextResponse.json({ key: keyRow?.key_value });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const { machineId } = (await request.json()) as DeviceKeyCreateRequest;

        if (!machineId) {
            return NextResponse.json({ error: 'Machine ID is required' }, { status: 400 });
        }

        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        const profileRow = profile as Pick<ProfileRow, "role"> | null;
        if (!profileRow || profileRow.role !== 'admin') {
            return NextResponse.json({ error: 'Only admins can manage keys' }, { status: 403 });
        }

        // 1. Revoke existing keys
        await supabase
            .from('device_keys')
            .update({ revoked_at: new Date().toISOString() })
            .eq('machine_id', machineId)
            .is('revoked_at', null);

        // 2. Generate new key
        const newKeyValue = `pk_device_${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`;

        await supabase
            .from('device_keys')
            .insert({
                machine_id: machineId,
                key_value: newKeyValue
            });

        return NextResponse.json({ key: newKeyValue });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
