import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { Database } from "@/types/database.types";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2024-12-18.acacia" as any,
});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

export async function POST(request: Request) {
    try {
        const { machine_id, service_type, customer_email } = await request.json();

        // 1. Fetch machine and owner details
        const { data: machine, error: machineError } = await supabase
            .from("machines")
            .select(`
        *,
        profiles:owner_id (stripe_connect_id)
      `)
            .eq("id", machine_id)
            .single();

        if (machineError || !machine) {
            return NextResponse.json({ error: "Machine not found" }, { status: 404 });
        }

        const price = (service_type === "self_serve" ? machine.price_self_serve : machine.price_service) || 0;
        const owner = machine.profiles as any;

        // 2. Prepare Stripe Session params
        const sessionParams: Stripe.Checkout.SessionCreateParams = {
            payment_method_types: ["card"],
            line_items: [
                {
                    price_data: {
                        currency: "usd",
                        product_data: {
                            name: `${machine.name} - ${service_type === "self_serve" ? "Self-Service Wash" : "Done-For-You Service"}`,
                            description: `Activation for ${machine.name} unit.`,
                        },
                        unit_amount: price * 100, // Stripe uses cents
                    },
                    quantity: 1,
                },
            ],
            mode: "payment",
            metadata: {
                machine_id: machine.id,
                service_type,
                customer_email,
            },
            success_url: `${process.env.NEXT_PUBLIC_APP_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/machine/${machine.id}`,
        };

        // 3. Handle split payment if owner connected to Stripe
        if (owner?.stripe_connect_id) {
            // Calculate application fee (e.g. 20%)
            const platformFeePercent = parseInt(process.env.STRIPE_PLATFORM_FEE_PERCENT || "20");
            const applicationFeeAmount = Math.floor(price * 100 * (platformFeePercent / 100));

            sessionParams.payment_intent_data = {
                application_fee_amount: applicationFeeAmount,
                transfer_data: {
                    destination: owner.stripe_connect_id,
                },
            };
        }

        const session = await stripe.checkout.sessions.create(sessionParams);

        return NextResponse.json({ checkout_url: session.url });
    } catch (error: any) {
        console.error("Stripe Checkout Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
