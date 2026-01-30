import { createAdminClient, createClient } from '@/lib/supabase/server';
import { stripe } from '@/lib/stripe';
import { NextResponse } from 'next/server';
import { Database } from "@/types/database.types";

type ProfileStripe = Pick<Database["public"]["Tables"]["profiles"]["Row"], "role" | "stripe_connect_id" | "email">;
type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

export async function POST() {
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
            .single();

        const profileRow = profile as ProfileStripe | null;
        if (!profileRow || profileRow.role !== 'owner') {
            return NextResponse.json({ error: 'Only owners can onboard' }, { status: 403 });
        }

        let accountId = profileRow.stripe_connect_id;

        // 2. Create Stripe Express account if not exists
        if (!accountId) {
            const account = await stripe.accounts.create({
                type: 'express',
                email: profileRow.email,
                capabilities: {
                    card_payments: { requested: true },
                    transfers: { requested: true },
                },
            });
            accountId = account.id;

            // Update profile with stripe_connect_id
            const admin = createAdminClient();
            const updatePayload: ProfileUpdate = { stripe_connect_id: accountId };
            const { error: updateError } = await admin
                .from('profiles')
                .update(updatePayload)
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
    } catch (error: unknown) {
        console.error('Stripe Onboarding Error:', error);
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
