"use client";

import { useState } from "react";
import {
    Check,
    Zap,
    Crown,
    Rocket,
    ShieldCheck,
    ArrowRight,
    CreditCard,
    Loader2
} from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

export default function SubscriptionPage() {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [currentPlan] = useState("Gold"); // Simulation

    const handleManageBilling = async () => {
        setIsLoading(true);
        try {
            const response = await fetch("/api/stripe/portal", { method: "POST" });
            const data = await response.json();
            if (data.url) {
                window.location.href = data.url;
            } else {
                throw new Error(data.error || "Failed to load portal");
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Unknown error";
            toast({ variant: "destructive", title: "Billing Error", description: message });
        } finally {
            setIsLoading(false);
        }
    };

    const plans = [
        {
            name: "Silver",
            price: "49",
            description: "Perfect for single machine operators.",
            icon: Rocket,
            features: ["Up to 2 Machines", "Basic Telemetry", "Email Support", "20% Transaction Fee"],
            color: "slate"
        },
        {
            name: "Gold",
            price: "149",
            description: "The sweet spot for growing fleets.",
            icon: Zap,
            popular: true,
            features: ["Up to 10 Machines", "Real-time Alerts", "Priority Support", "15% Transaction Fee", "Custom QR Branding"],
            color: "teal"
        },
        {
            name: "Platinum",
            price: "399",
            description: "Unlimited power for enterprise owners.",
            icon: Crown,
            features: ["Unlimited Machines", "Advanced Analytics", "24/7 Phone Support", "10% Transaction Fee", "White-label Dashboard"],
            color: "blue"
        }
    ];

    return (
        <div className="space-y-8 pb-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Subscription Plan</h1>
                    <p className="text-slate-500 mt-1">Scale your dog wash Empire with the right tools.</p>
                </div>
                <Button
                    onClick={handleManageBilling}
                    disabled={isLoading}
                    className="rounded-[1.25rem] h-12 px-6 bg-slate-900 hover:bg-black text-white font-bold transition-all shadow-lg shadow-black/10"
                >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CreditCard className="w-4 h-4 mr-2" />}
                    Manage Billing & Invoices
                </Button>
            </div>

            {/* Plan Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {plans.map((plan) => (
                    <Card key={plan.name} className={`rounded-[2.5rem] border-none shadow-xl overflow-hidden relative flex flex-col ${plan.popular ? "ring-4 ring-teal-500/20" : ""
                        }`}>
                        {plan.popular && (
                            <div className="absolute top-6 right-6">
                                <Badge className="bg-teal-500 text-white border-none font-bold uppercase text-[10px] tracking-widest px-3">Popular Choice</Badge>
                            </div>
                        )}
                        <CardHeader className="p-10 pb-0">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 ${plan.color === 'teal' ? 'bg-teal-50 text-teal-600' :
                                    plan.color === 'blue' ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-600'
                                }`}>
                                <plan.icon className="w-8 h-8" />
                            </div>
                            <CardTitle className="text-2xl font-black">{plan.name}</CardTitle>
                            <CardDescription className="text-slate-500 text-sm mt-2">{plan.description}</CardDescription>
                            <div className="mt-6 flex items-baseline gap-1">
                                <span className="text-5xl font-black text-slate-900">${plan.price}</span>
                                <span className="text-slate-400 font-bold">/mo</span>
                            </div>
                        </CardHeader>

                        <CardContent className="p-10 flex-1">
                            <ul className="space-y-4">
                                {plan.features.map((feature) => (
                                    <li key={feature} className="flex items-center gap-3 text-sm text-slate-600 font-medium">
                                        <div className="w-5 h-5 rounded-full bg-green-50 flex items-center justify-center">
                                            <Check className="w-3 h-3 text-green-600" />
                                        </div>
                                        {feature}
                                    </li>
                                ))}
                            </ul>
                        </CardContent>

                        <CardFooter className="p-10 pt-0">
                            <Button
                                variant={plan.name === currentPlan ? "outline" : "default"}
                                className={`w-full h-14 rounded-2xl text-lg font-bold transition-all ${plan.name === currentPlan
                                        ? "border-2 border-slate-200 text-slate-400 hover:bg-slate-50"
                                        : plan.color === 'teal'
                                            ? "bg-teal-600 hover:bg-teal-700 text-white shadow-lg shadow-teal-600/20"
                                            : plan.color === 'blue'
                                                ? "bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20"
                                                : "bg-slate-900 hover:bg-black text-white"
                                    }`}
                            >
                                {plan.name === currentPlan ? "Current Active Plan" : "Upgrade Now"}
                                {plan.name !== currentPlan && <ArrowRight className="w-5 h-5 ml-2" />}
                            </Button>
                        </CardFooter>
                    </Card>
                ))}
            </div>

            {/* Trust Footer */}
            <div className="mt-12 p-8 rounded-[2.5rem] bg-slate-50 border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4 text-slate-400">
                    <ShieldCheck className="w-10 h-10" />
                    <div>
                        <p className="font-bold text-slate-900">Secure Payments via Stripe</p>
                        <p className="text-xs">Your data is protected with 256-bit SSL encryption and PCI Level 1 compliance.</p>
                    </div>
                </div>
                <div className="flex gap-4 opacity-30 grayscale">
                    {/* Placeholder for card logos */}
                    <div className="w-12 h-8 bg-slate-300 rounded" />
                    <div className="w-12 h-8 bg-slate-300 rounded" />
                    <div className="w-12 h-8 bg-slate-300 rounded" />
                </div>
            </div>
        </div>
    );
}
