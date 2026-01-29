import { createClient } from '@/lib/supabase/server';
import { stripe } from '@/lib/stripe';
import { NextResponse } from 'next/server';

export async function POST() {
    try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { data: profile } = await supabase
            .from('profiles')
            .select('role, stripe_connect_id')
            .eq('id', user.id)
            .single() as any;

        if (!profile || profile.role !== 'owner') {
            return NextResponse.json({ error: 'Only owners can access Stripe' }, { status: 403 });
        }

        if (!profile.stripe_connect_id) {
            return NextResponse.json({ error: 'Stripe account not connected' }, { status: 400 });
        }

        const loginLink = await stripe.accounts.createLoginLink(profile.stripe_connect_id);

        return NextResponse.json({ url: loginLink.url });
    } catch (error: any) {
        console.error('Stripe Login Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
