import { createClient } from '@/lib/supabase/server';
import { stripe } from '@/lib/stripe';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { data: profile } = await supabase
            .from('profiles')
            .select('stripe_connect_id, email, role')
            .eq('id', user.id)
            .single() as any;

        if (!profile || profile.role !== 'owner') {
            return NextResponse.json({ error: 'Only owners can manage subscriptions' }, { status: 403 });
        }

        // Since we are using Stripe Connect, we might want the portal for the PLATFORM customer
        // or for the CONNECT account. Usually, platform subscriptions are for the Platform Customer.
        // We'll look up or create a Stripe Customer for this user if it doesn't exist.

        let stripeCustomerId = (profile as any).stripe_customer_id;

        if (!stripeCustomerId) {
            // Find customer by email or create
            const customers = await stripe.customers.list({ email: profile.email, limit: 1 });
            if (customers.data.length > 0) {
                stripeCustomerId = customers.data[0].id;
            } else {
                const customer = await stripe.customers.create({
                    email: profile.email,
                    metadata: { supabase_user_id: user.id }
                });
                stripeCustomerId = customer.id;
            }

            // Update profile with stripe_customer_id
            await (supabase
                .from('profiles') as any)
                .update({ stripe_customer_id: stripeCustomerId })
                .eq('id', user.id);
        }

        const session = await stripe.billingPortal.sessions.create({
            customer: stripeCustomerId,
            return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/owner/subscription`,
        });

        return NextResponse.json({ url: session.url });
    } catch (error: any) {
        console.error('Stripe Portal Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
