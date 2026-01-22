import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { Database } from "@/types/database.types";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2024-12-18.acacia" as any,
});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(request: Request) {
    const body = await request.text();
    const signature = headers().get("stripe-signature") as string;

    let event: Stripe.Event;

    try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (error: any) {
        return NextResponse.json({ error: `Webhook Error: ${error.message}` }, { status: 400 });
    }

    if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session;
        const { machine_id, service_type, customer_email } = session.metadata || {};

        if (machine_id && service_type) {
            // 1. Activate Machine
            if (service_type === "self_serve") {
                const activeUntil = new Date();
                activeUntil.setMinutes(activeUntil.getMinutes() + 15); // 15 mins activation

                const { error: updateError } = await supabase
                    .from("machines")
                    .update({
                        active_until: activeUntil.toISOString(),
                        status: "online"
                    } as any)
                    .eq("id", machine_id);

                if (updateError) console.error("Activation Error:", updateError);

                // 2. Log Action
                await supabase.from("device_logs").insert({
                    machine_id: machine_id,
                    action_type: "SELF_SERVE",
                    amount_charged: session.amount_total ? session.amount_total / 100 : 0,
                    metadata: { stripe_session_id: session.id }
                } as any);
            } else if (service_type === "done_for_you") {
                // Generate 6-digit service code
                const code = Math.floor(100000 + Math.random() * 900000).toString();

                let creatorId = null;
                if (customer_email) {
                    const { data: userProfile } = await supabase
                        .from("profiles")
                        .select("id")
                        .eq("email", customer_email)
                        .single();
                    if (userProfile) creatorId = (userProfile as any).id;
                }

                await supabase.from("service_codes").insert({
                    code: code,
                    machine_id: machine_id,
                    creator_id: creatorId,
                    amount_credits: 35
                } as any);

                // 2. Log Action
                await supabase.from("device_logs").insert({
                    machine_id: machine_id,
                    action_type: "VOUCHER_REDEEM",
                    metadata: { stripe_session_id: session.id, generated_code: code }
                } as any);
            }
        }
    }

    return NextResponse.json({ received: true });
}
