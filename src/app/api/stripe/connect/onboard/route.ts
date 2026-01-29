import { createAdminClient, createClient } from '@/lib/supabase/server';
import { stripe } from '@/lib/stripe';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // 1. Fetch user profile to check role and existing stripe_connect_id
        const { data: profile } = await supabase
            .from('profiles')
            .select('role, stripe_connect_id, email')
            .eq('id', user.id)
            .single() as any;

        if (!profile || profile.role !== 'owner') {
            return NextResponse.json({ error: 'Only owners can onboard' }, { status: 403 });
        }

        let accountId = profile.stripe_connect_id;

        // 2. Create Stripe Express account if not exists
        if (!accountId) {
            const account = await stripe.accounts.create({
                type: 'express',
                email: profile.email,
                capabilities: {
                    card_payments: { requested: true },
                    transfers: { requested: true },
                },
            });
            accountId = account.id;

            // Update profile with stripe_connect_id
            const admin = createAdminClient();
            const { error: updateError } = await admin
                .from('profiles')
                .update({ stripe_connect_id: accountId } as any)
                .eq('id', user.id);
            if (updateError) {
                throw updateError;
            }
        }

        // 3. Create Account Link
        const accountLink = await stripe.accountLinks.create({
            account: accountId,
            refresh_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/owner/machines?stripe=refresh`,
            return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/owner/machines?stripe=success`,
            type: 'account_onboarding',
        });

        return NextResponse.json({ url: accountLink.url });
    } catch (error: any) {
        console.error('Stripe Onboarding Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
