"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Bath, Loader2, Lock, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ResetPasswordPage() {
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [hasSession, setHasSession] = useState(false);
    const router = useRouter();
    const supabase = createClient();
    const { toast } = useToast();

    useEffect(() => {
        const handleRecovery = async () => {
            // 1. Check if we have a code in the URL (PKCE)
            const params = new URLSearchParams(window.location.search);
            const code = params.get("code");

            if (code) {
                const { error } = await supabase.auth.exchangeCodeForSession(code);
                if (error) {
                    toast({
                        variant: "destructive",
                        title: "Reset Session Failed",
                        description: error.message,
                    });
                    return;
                }
                setHasSession(true);
            } else {
                // 2. Fallback to session check (Implicit or existing)
                const { data: { session } } = await supabase.auth.getSession();
                if (session) {
                    setHasSession(true);
                } else {
                    toast({
                        variant: "destructive",
                        title: "Invalid Session",
                        description: "No active recovery session detected. Please request a new link.",
                    });
                }
            }
        };
        handleRecovery();
    }, [supabase, toast]);

    const handleUpdatePassword = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Passwords do not match.",
            });
            return;
        }

        setIsLoading(true);

        try {
            const { error } = await supabase.auth.updateUser({
                password: password,
            });

            if (error) {
                toast({
                    variant: "destructive",
                    title: "Update failed",
                    description: error.message,
                });
            } else {
                setIsSuccess(true);
                toast({
                    title: "Password Updated",
                    description: "Your session is now secure.",
                });
                setTimeout(() => {
                    router.push("/dashboard");
                }, 2000);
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
            <Card className="w-full max-w-md border-slate-200 shadow-xl rounded-3xl overflow-hidden">
                <CardHeader className="space-y-1 bg-white pt-8 text-center border-b border-slate-50">
                    <div className="flex justify-center mb-4">
                        <div className="w-12 h-12 bg-teal-600 rounded-2xl flex items-center justify-center shadow-lg shadow-teal-600/20">
                            <Bath className="text-white w-6 h-6" />
                        </div>
                    </div>
                    <CardTitle className="text-2xl font-bold">New Password</CardTitle>
                    <CardDescription>
                        {isSuccess
                            ? "Your password has been changed successfully."
                            : "Create a strong password for your PetScrub account."}
                    </CardDescription>
                </CardHeader>
                <CardContent className="bg-white py-8">
                    {!isSuccess ? (
                        <form onSubmit={handleUpdatePassword} className="space-y-4">
                            {!hasSession && (
                                <div className="p-4 bg-orange-50 text-orange-700 text-xs rounded-xl border border-orange-100 mb-4">
                                    Warning: No active recovery session detected. This might fail if the link wasn&apos;t clicked correctly.
                                </div>
                            )}
                            <div className="space-y-2">
                                <Label htmlFor="password">New Password</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                    <Input
                                        id="password"
                                        type="password"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        className="rounded-xl h-12 pl-10"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="confirmPassword">Confirm Password</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                    <Input
                                        id="confirmPassword"
                                        type="password"
                                        placeholder="••••••••"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                        className="rounded-xl h-12 pl-10"
                                    />
                                </div>
                            </div>
                            <Button
                                className="w-full bg-slate-900 hover:bg-black text-white rounded-xl h-12 font-bold mt-4"
                                type="submit"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Updating Password...
                                    </>
                                ) : (
                                    "Save New Password"
                                )}
                            </Button>
                        </form>
                    ) : (
                        <div className="py-6 flex flex-col items-center justify-center text-center">
                            <div className="w-16 h-16 bg-green-50 text-green-600 rounded-3xl flex items-center justify-center mb-4">
                                <CheckCircle2 className="w-8 h-8" />
                            </div>
                            <p className="font-bold text-slate-900">Success!</p>
                            <p className="text-sm text-slate-500 mt-2">
                                Launching your dashboard in 2 seconds...
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
