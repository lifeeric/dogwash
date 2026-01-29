import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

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

        if (!profile || profile.role !== 'admin') {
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

        return NextResponse.json({ key: keyData.key_value });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const { machineId } = await request.json();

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

        if (!profile || profile.role !== 'admin') {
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
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
