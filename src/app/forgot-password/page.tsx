"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Bath, Loader2, ArrowLeft, MailCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isSent, setIsSent] = useState(false);
    const supabase = createClient();
    const { toast } = useToast();

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/reset-password`,
            });

            if (error) {
                toast({
                    variant: "destructive",
                    title: "Reset failed",
                    description: error.message,
                });
            } else {
                setIsSent(true);
                toast({
                    title: "Email sent",
                    description: "Check your inbox for the reset link.",
                });
            }
        } catch (error: unknown) {
            toast({
                variant: "destructive",
                title: "An error occurred",
                description: error instanceof Error ? error.message : "Something went wrong. Please try again.",
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
            <div className="absolute top-8 left-8">
                <Link href="/" className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center">
                        <Bath className="text-white w-5 h-5" />
                    </div>
                    <span className="text-xl font-bold tracking-tight text-slate-900">PetScrub</span>
                </Link>
            </div>

            <Card className="w-full max-w-md border-slate-200 shadow-xl rounded-3xl overflow-hidden">
                <CardHeader className="space-y-1 bg-white pt-8">
                    <Link href="/login" className="flex items-center text-xs text-slate-500 hover:text-teal-600 transition-colors mb-4 group">
                        <ArrowLeft className="w-3 h-3 mr-1 group-hover:-translate-x-1 transition-transform" />
                        Back to login
                    </Link>
                    <CardTitle className="text-2xl font-bold text-center">Reset Password</CardTitle>
                    <CardDescription className="text-center">
                        {!isSent
                            ? "Enter your email address and we&apos;ll send you a link to reset your password."
                            : "We&apos;ve sent a magic link to your email address."}
                    </CardDescription>
                </CardHeader>
                <CardContent className="bg-white pb-8">
                    {!isSent ? (
                        <form onSubmit={handleReset} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">Email Address</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="name@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    className="rounded-xl h-12"
                                />
                            </div>
                            <Button
                                className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl h-12 font-bold"
                                type="submit"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Sending link...
                                    </>
                                ) : (
                                    "Send Reset Link"
                                )}
                            </Button>
                        </form>
                    ) : (
                        <div className="py-6 flex flex-col items-center justify-center text-center">
                            <div className="w-16 h-16 bg-teal-50 text-teal-600 rounded-3xl flex items-center justify-center mb-4">
                                <MailCheck className="w-8 h-8" />
                            </div>
                            <p className="font-bold text-slate-900">Email Sent!</p>
                            <p className="text-sm text-slate-500 mt-2">
                                Didn&apos;t receive the email? Check your spam folder or{" "}
                                <button
                                    onClick={() => setIsSent(false)}
                                    className="text-teal-600 font-bold hover:underline"
                                >
                                    try again.
                                </button>
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
