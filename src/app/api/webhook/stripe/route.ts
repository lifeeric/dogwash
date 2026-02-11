import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { Database } from "@/types/database.types";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2024-12-18.acacia" as Stripe.LatestApiVersion,
});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey);

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(request: Request) {
    console.log('[Webhook] Request received');
    const body = await request.text();
    const signature = headers().get("stripe-signature");

    let event: Stripe.Event;

    try {
        if (!signature) {
            return NextResponse.json({ error: "Missing Stripe signature" }, { status: 400 });
        }
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error(`[Webhook] Signature verification failed: ${message}`);
        return NextResponse.json({ error: `Webhook Error: ${message}` }, { status: 400 });
    }

    if (event.type === "checkout.session.completed") {
        console.log('[Webhook] ===== CHECKOUT SESSION COMPLETED =====');
        const session = event.data.object as Stripe.Checkout.Session;
        console.log('[Webhook] Session ID:', session.id);
        const { machine_id, service_type, customer_email, direct_activate } = session.metadata || {};
        console.log('[Webhook] Metadata:', { machine_id, service_type, customer_email, direct_activate });

        if (!machine_id || !service_type) {
            console.error("[Webhook] Missing metadata in Stripe session");
            return NextResponse.json({ error: "Missing metadata" }, { status: 400 });
        }

        // Fetch Machine Details to get Owner ID
        const { data: machineData, error: machineError } = await supabaseAdmin
            .from("machines")
            .select("name, owner_id")
            .eq("id", machine_id)
            .single();

        if (machineError || !machineData) {
            console.error(`[Webhook] Machine ${machine_id} not found: ${machineError?.message}`);
            return NextResponse.json({ error: "Machine not found" }, { status: 404 });
        }

        const machine = machineData as { name: string; owner_id: string | null };
        console.log(`[Webhook] Processing ${service_type} for machine ${machine.name}`);

        // 1. Resolve Profile and Handle Credits
        let payerId = null;
        if (customer_email) {
            const { data: profile } = await supabaseAdmin
                .from("profiles")
                .select("id, credits_available")
                .eq("email", customer_email)
                .single();

            if (profile) {
                payerId = profile.id;

                // Add 1 Credit to account (Every purchase grants a credit)
                await supabaseAdmin
                    .from("profiles")
                    .update({ credits_available: (profile.credits_available || 0) + 1 })
                    .eq("id", profile.id);
            }
        }

        // 2. Generate Voucher Code for ALL Purchases (Universal Flow)
        console.log('[Webhook] ===== GENERATING VOUCHER CODE =====');
        // Every payment now gets a voucher code that can be used immediately or saved for later
        const voucherCode = Math.floor(100000 + Math.random() * 900000).toString();
        const serviceAmount = service_type === "self_serve" ? 15 : 35;
        console.log('[Webhook] Generated voucher code:', voucherCode, 'Amount:', serviceAmount);

        console.log('[Webhook] Inserting service code into database...');
        const creatorId = payerId ?? machine.owner_id;
        if (!creatorId) {
            console.error("[Webhook] Missing creator_id for service code");
            return NextResponse.json({ error: "Missing creator_id" }, { status: 400 });
        }

        const serviceCodeInsert = {
            code: voucherCode,
            machine_id: machine_id,
            creator_id: creatorId,
            amount_credits: serviceAmount,
            status: "pending"
        };

        const { error: serviceCodeError } = await supabaseAdmin
            .from("service_codes")
            .insert(serviceCodeInsert as Database["public"]["Tables"]["service_codes"]["Insert"]);

        if (serviceCodeError) {
            console.error('[Webhook] ERROR inserting service code:', serviceCodeError);
        } else {
            console.log('[Webhook] ✓ Service code inserted successfully');
        }

        // 3. Record Professional Transaction Ledger (with voucher code)
        console.log('[Webhook] Creating transaction record with voucher code...');
        const amountTotal = session.amount_total ? session.amount_total / 100 : (service_type === "self_serve" ? 15 : 35);
        const platformFeePercent = parseInt(process.env.STRIPE_PLATFORM_FEE_PERCENT || "20");
        const amountPlatformFee = amountTotal * (platformFeePercent / 100);
        const amountOwnerNet = amountTotal - amountPlatformFee;

        const transactionInsert = {
            machine_id,
            owner_id: machine.owner_id,
            payer_id: payerId,
            stripe_session_id: session.id,
            amount_total: amountTotal,
            amount_platform_fee: amountPlatformFee,
            amount_owner_net: amountOwnerNet,
            currency: session.currency || 'usd',
            status: 'completed'
        };

        const { error: transactionError } = await supabaseAdmin
            .from("transactions")
            .insert(transactionInsert as unknown as Database["public"]["Tables"]["transactions"]["Insert"]);

        if (transactionError) {
            console.error('[Webhook] ERROR creating transaction:', transactionError);
        } else {
            console.log('[Webhook] ✓ Transaction created with voucher code:', voucherCode);
        }

        // 4. Record Device Log for Activity Feed
        console.log('[Webhook] Recording device log for activity feed...');
        const logInsert = {
            machine_id,
            payer_id: payerId,
            actor_id: payerId, // If null, indicates guest/system
            action_type: 'SELF_SERVE',
            metadata: {
                method: "stripe",
                session_id: session.id,
                voucher_code: voucherCode,
                email: customer_email || session.customer_details?.email
            }
        };

        const { error: logError } = await supabaseAdmin
            .from("device_logs")
            .insert(logInsert as any);

        if (logError) {
            console.error('[Webhook] ERROR recording device log:', logError);
        } else {
            console.log('[Webhook] ✓ Device log recorded for email:', customer_email || session.customer_details?.email);
        }
    }

    return NextResponse.json({ received: true });
}
