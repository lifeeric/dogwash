import { createClient } from '@/lib/supabase/server';
import { stripe } from '@/lib/stripe';
import { NextResponse } from 'next/server';
import { Database } from "@/types/database.types";

type ProfileStripe = Pick<Database["public"]["Tables"]["profiles"]["Row"], "role" | "stripe_connect_id">;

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
            .single();

        const profileRow = profile as ProfileStripe | null;

        if (!profileRow || profileRow.role !== 'owner') {
            return NextResponse.json({ error: 'Only owners can access Stripe' }, { status: 403 });
        }

        if (!profileRow.stripe_connect_id) {
            return NextResponse.json({ error: 'Stripe account not connected' }, { status: 400 });
        }

        const loginLink = await stripe.accounts.createLoginLink(profileRow.stripe_connect_id);

        return NextResponse.json({ url: loginLink.url });
    } catch (error: unknown) {
        console.error('Stripe Login Error:', error);
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
