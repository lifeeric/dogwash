"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CheckCircle2, Bath, ArrowRight, Smartphone } from "lucide-react";

export default function SuccessPage() {
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md rounded-[2.5rem] border-none shadow-2xl overflow-hidden text-center">
                <div className="h-32 bg-teal-600 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 blur-2xl rounded-full" />
                    <CheckCircle2 className="text-white w-16 h-16 relative z-10" />
                </div>

                <CardHeader className="pt-8">
                    <CardTitle className="text-3xl font-black text-slate-900">Payment Successful!</CardTitle>
                    <CardDescription className="text-lg font-medium text-slate-500 mt-2">
                        Your machine is being activated.
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-6 pb-10">
                    <div className="bg-teal-50 p-6 rounded-[2rem] border border-teal-100">
                        <div className="flex items-center gap-4 text-left">
                            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">
                                <Smartphone className="text-teal-600 w-6 h-6 animate-pulse" />
                            </div>
                            <div>
                                <p className="font-bold text-slate-900">Activating Unit...</p>
                                <p className="text-xs text-slate-500">The machine will turn on in ~3 seconds.</p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <Link href="/" className="block">
                            <Button size="lg" className="w-full h-14 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold group">
                                Back to Home
                                <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </Button>
                        </Link>
                    </div>

                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                        Receipt sent to your email
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
