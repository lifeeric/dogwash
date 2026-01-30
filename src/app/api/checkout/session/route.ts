import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { Database } from "@/types/database.types";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2024-12-18.acacia" as Stripe.LatestApiVersion,
});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey);

type ServiceType = "self_serve" | "done_for_you" | "service";

type CheckoutRequest = {
    machine_id: string;
    service_type: ServiceType;
    customer_email?: string;
    direct_activate?: boolean;
};

type MachineWithOwner = {
    id: string;
    name: string;
    price_self_serve: number;
    price_service: number;
    owner_id: string;
    profiles: { stripe_connect_id: string | null } | null;
};

export async function POST(request: Request) {
    try {
        const { machine_id, service_type, customer_email, direct_activate = true } = (await request.json()) as CheckoutRequest;

        // 1. Fetch machine and owner details
        const { data: machineData, error: machineError } = await supabaseAdmin
            .from("machines")
            .select(`
                id, name, price_self_serve, price_service, owner_id,
                profiles:owner_id (stripe_connect_id)
            `)
            .eq("id", machine_id)
            .single();

        if (machineError || !machineData) {
            return NextResponse.json({ error: "Machine not found" }, { status: 404 });
        }

        const machine = machineData as unknown as MachineWithOwner;
        const price = (service_type === "self_serve" ? machine.price_self_serve : machine.price_service) || 0;
        const owner = machine.profiles;

        // 2. Prepare Stripe Session params
        const sessionParams: Stripe.Checkout.SessionCreateParams = {
            payment_method_types: ["card"],
            line_items: [
                {
                    price_data: {
                        currency: "usd",
                        product_data: {
                            name: `${machine.name} - ${service_type === "self_serve" ? "Self-Service Wash" : "Done-For-You Service"}`,
                            description: direct_activate
                                ? `Instant activation for ${machine.name}.`
                                : `Adding 1 Wash Credit to account for ${machine.name}.`,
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
                customer_email: customer_email ?? "",
                direct_activate: direct_activate.toString(),
            },
            success_url: `${process.env.NEXT_PUBLIC_APP_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/machine/${machine.id}`,
        };

        // 3. Handle split payment if owner connected to Stripe
        if (owner?.stripe_connect_id) {
            const account = (await stripe.accounts.retrieve(owner.stripe_connect_id)) as unknown as Stripe.Account | Stripe.DeletedAccount;
            if ("deleted" in account && account.deleted) {
                return NextResponse.json({ error: "Owner Stripe account is no longer available." }, { status: 400 });
            }

            const stripeAccount = account as Stripe.Account;
            const transfersActive = stripeAccount.capabilities?.transfers === "active";
            const payoutsEnabled = stripeAccount.payouts_enabled === true;

            if (!transfersActive || !payoutsEnabled) {
                return NextResponse.json({
                    error: "Owner Stripe account isn't ready for transfers. Please complete Stripe onboarding to enable payouts."
                }, { status: 400 });
            }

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
    } catch (error: unknown) {
        console.error("Stripe Checkout Error:", error);
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
