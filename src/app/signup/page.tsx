"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Bath, Loader2, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function SignupPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fullName, setFullName] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const router = useRouter();
    const supabase = createClient();
    const { toast } = useToast();

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const { error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: fullName,
                    },
                    emailRedirectTo: `${window.location.origin}/auth/callback`,
                },
            });

            if (error) {
                toast({
                    variant: "destructive",
                    title: "Signup failed",
                    description: error.message,
                });
            } else {
                setIsSuccess(true);
                toast({
                    title: "Account created",
                    description: "Please check your email to verify your account.",
                });
            }
        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "An error occurred",
                description: "Something went wrong while signing up.",
            });
        } finally {
            setIsLoading(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
                <Card className="w-full max-w-md border-slate-200 shadow-xl rounded-3xl overflow-hidden text-center">
                    <CardHeader className="pt-10">
                        <div className="flex justify-center mb-4">
                            <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center">
                                <CheckCircle2 className="text-teal-600 w-10 h-10" />
                            </div>
                        </div>
                        <CardTitle className="text-2xl font-bold">Check your email</CardTitle>
                        <CardDescription className="text-lg">
                            We've sent a verification link to <span className="font-bold text-slate-900">{email}</span>.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="pb-10">
                        <p className="text-slate-500 mb-8">
                            Once you verify your account, you'll be able to access the PetScrub platform.
                        </p>
                        <Link href="/login">
                            <Button variant="outline" className="rounded-xl">
                                Back to Login
                            </Button>
                        </Link>
                    </CardContent>
                </Card>
            </div>
        );
    }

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
                    <CardTitle className="text-2xl font-bold text-center">Create an account</CardTitle>
                    <CardDescription className="text-center">
                        Join 500+ pet owners scaling their business
                    </CardDescription>
                </CardHeader>
                <CardContent className="bg-white pb-6">
                    <form onSubmit={handleSignup} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="fullName">Full Name</Label>
                            <Input
                                id="fullName"
                                placeholder="John Doe"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                required
                                className="rounded-xl"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="rounded-xl"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="rounded-xl"
                            />
                            <p className="text-[10px] text-slate-500">
                                Must be at least 8 characters long.
                            </p>
                        </div>
                        <Button
                            className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl h-11"
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Creating account...
                                </>
                            ) : (
                                "Sign up"
                            )}
                        </Button>
                    </form>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t border-slate-100 py-4 flex justify-center">
                    <p className="text-sm text-slate-600">
                        Already have an account?{" "}
                        <Link href="/login" className="text-teal-600 font-semibold hover:underline">
                            Log in
                        </Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    );
}
