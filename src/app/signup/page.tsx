"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Bath, Loader2, CheckCircle2, ShieldCheck, UserCircle, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type AppRole = 'admin' | 'owner' | 'contractor';

export default function SignupPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fullName, setFullName] = useState("");
    const [role, setRole] = useState<AppRole>("owner");
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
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
                        role: role,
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
                    description: `Successfully registered as ${role}. Please check your email.`,
                });
            }
        } catch (error: unknown) {
            toast({
                variant: "destructive",
                title: "An error occurred",
                description: error instanceof Error ? error.message : "Something went wrong while signing up.",
            });
        } finally {
            setIsLoading(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
                <Card className="w-full max-w-md border-slate-200 shadow-xl rounded-[2.5rem] overflow-hidden text-center">
                    <CardHeader className="pt-10">
                        <div className="flex justify-center mb-4">
                            <div className="w-20 h-20 bg-teal-100 rounded-full flex items-center justify-center">
                                <CheckCircle2 className="text-teal-600 w-12 h-12" />
                            </div>
                        </div>
                        <CardTitle className="text-2xl font-black text-slate-900">Verify your identity</CardTitle>
                        <CardDescription className="text-lg px-4">
                            We&apos;ve sent a secure verification link to <span className="font-bold text-teal-600">{email}</span>.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="pb-10">
                        <p className="text-slate-500 mb-8 px-6 text-sm">
                            Once verified, you can access your profile as an <span className="font-bold uppercase tracking-widest text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-700">{role}</span>.
                        </p>
                        <Link href="/login">
                            <Button className="rounded-xl bg-slate-900 px-8 h-12 font-bold hover:bg-black">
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
                    <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center shadow-lg shadow-teal-600/20">
                        <Bath className="text-white w-6 h-6" />
                    </div>
                    <span className="text-2xl font-black tracking-tighter text-slate-900">PetScrub</span>
                </Link>
            </div>

            <Card className="w-full max-w-md border-slate-200 shadow-2xl rounded-[3rem] overflow-hidden bg-white">
                <CardHeader className="space-y-1 pt-10 pb-6 text-center">
                    <CardTitle className="text-3xl font-black text-slate-900">Create Account</CardTitle>
                    <CardDescription className="text-slate-500">
                        Join the future of pet hygiene.
                    </CardDescription>
                </CardHeader>
                <CardContent className="pb-6">
                    <div className="mb-8">
                        <Label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3 block text-center">Select your workspace role</Label>
                        <Tabs defaultValue="owner" onValueChange={(v) => setRole(v as AppRole)} className="w-full">
                            <TabsList className="grid grid-cols-3 gap-2 bg-slate-50 p-1.5 rounded-2xl h-14">
                                <TabsTrigger value="admin" className="rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-teal-600 font-bold transition-all gap-2">
                                    <ShieldCheck className="w-4 h-4" />
                                    Admin
                                </TabsTrigger>
                                <TabsTrigger value="owner" className="rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-teal-600 font-bold transition-all gap-2">
                                    <UserCircle className="w-4 h-4" />
                                    Owner
                                </TabsTrigger>
                                <TabsTrigger value="contractor" className="rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-teal-600 font-bold transition-all gap-2">
                                    <Briefcase className="w-4 h-4" />
                                    Groomer
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </div>

                    <form onSubmit={handleSignup} className="space-y-5">
                        <div className="space-y-2">
                            <Label htmlFor="fullName" className="text-xs font-bold text-slate-700 ml-1">Full Name</Label>
                            <Input
                                id="fullName"
                                placeholder="Alexander Hamilton"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                required
                                className="rounded-2xl bg-slate-50 border-none h-12 px-4 font-medium focus:ring-2 focus:ring-teal-500/20 transition-all"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email" className="text-xs font-bold text-slate-700 ml-1">Work Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="name@company.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="rounded-2xl bg-slate-50 border-none h-12 px-4 font-medium focus:ring-2 focus:ring-teal-500/20 transition-all"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password" className="text-xs font-bold text-slate-700 ml-1">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="rounded-2xl bg-slate-50 border-none h-12 px-4 font-medium focus:ring-2 focus:ring-teal-500/20 transition-all"
                            />
                            <div className="flex items-center gap-1.5 ml-1 pt-1">
                                <CheckCircle2 className="w-3 h-3 text-slate-300" />
                                <p className="text-[10px] text-slate-400 font-medium">Minimum 8 characters long</p>
                            </div>
                        </div>
                        <Button
                            className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-2xl h-14 font-black text-lg shadow-xl shadow-teal-600/20 transition-all hover:-translate-y-0.5"
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    Creating Profile...
                                </>
                            ) : (
                                `Join as ${role === 'contractor' ? 'Groomer' : role.charAt(0).toUpperCase() + role.slice(1)}`
                            )}
                        </Button>
                    </form>
                </CardContent>
                <CardFooter className="bg-slate-50/50 border-t border-slate-100 py-6 flex justify-center">
                    <p className="text-sm text-slate-500 font-medium">
                        Already have an account?{" "}
                        <Link href="/login" className="text-teal-600 font-black hover:underline transition-all">
                            Log in
                        </Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    );
}
