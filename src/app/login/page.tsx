"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Bath, Loader2, Smartphone, ShieldCheck, UserCircle, Briefcase, ChevronRight, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type AppRole = 'admin' | 'owner' | 'contractor';

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [selectedTab, setSelectedTab] = useState<AppRole>("owner");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();
    const supabase = createClient();
    const { toast } = useToast();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            const { error: loginError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (loginError) {
                setError(loginError.message);
                toast({
                    variant: "destructive",
                    title: "Login failed",
                    description: loginError.message,
                });
            } else {
                router.push("/dashboard");
                router.refresh();
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Something went wrong while logging in.";
            setError(message);
            toast({
                variant: "destructive",
                title: "An error occurred",
                description: message,
            });
        } finally {
            setIsLoading(false);
        }
    };

    const getRoleLabel = () => {
        switch (selectedTab) {
            case 'admin': return 'Administrator';
            case 'owner': return 'Machine Owner';
            case 'contractor': return 'Groomer / Staff';
            default: return 'User';
        }
    };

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
                    <CardTitle className="text-3xl font-black text-slate-900">Welcome Back</CardTitle>
                    <CardDescription className="text-slate-500">
                        Securely sign in to your {getRoleLabel()} portal.
                    </CardDescription>
                </CardHeader>
                <CardContent className="pb-8">
                    <div className="mb-8">
                        <Tabs defaultValue="owner" onValueChange={(v) => setSelectedTab(v as AppRole)} className="w-full">
                            <TabsList className="grid grid-cols-3 gap-2 bg-slate-50 p-1.5 rounded-2xl h-14">
                                <TabsTrigger value="admin" className="rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-teal-600 font-bold transition-all gap-2 px-1 text-xs sm:text-sm">
                                    <ShieldCheck className="w-4 h-4" />
                                    Admin
                                </TabsTrigger>
                                <TabsTrigger value="owner" className="rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-teal-600 font-bold transition-all gap-2 px-1 text-xs sm:text-sm">
                                    <UserCircle className="w-4 h-4" />
                                    Owner
                                </TabsTrigger>
                                <TabsTrigger value="contractor" className="rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-teal-600 font-bold transition-all gap-2 px-1 text-xs sm:text-sm">
                                    <Briefcase className="w-4 h-4" />
                                    Groomer
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                            <div className="space-y-1">
                                <p className="text-sm font-black text-red-900 leading-tight">Authentication Error</p>
                                <p className="text-xs text-red-700 font-medium">{error}</p>
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="email" className="text-xs font-bold text-slate-700 ml-1">Email Address</Label>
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
                            <div className="flex items-center justify-between ml-1">
                                <Label htmlFor="password" className="text-xs font-bold text-slate-700">Password</Label>
                                <Link
                                    href="/forgot-password"
                                    className="text-[10px] font-bold text-teal-600 hover:underline uppercase tracking-wider"
                                >
                                    Forgot?
                                </Link>
                            </div>
                            <Input
                                id="password"
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="rounded-2xl bg-slate-50 border-none h-12 px-4 font-medium focus:ring-2 focus:ring-teal-500/20 transition-all"
                            />
                        </div>
                        <Button
                            className="w-full bg-slate-900 hover:bg-black text-white rounded-2xl h-14 font-black text-lg transition-all hover:-translate-y-0.5"
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    Authenticating...
                                </>
                            ) : (
                                "Sign In"
                            )}
                        </Button>
                    </form>
                </CardContent>
                <CardFooter className="bg-slate-50/50 border-t border-slate-100 py-8 flex flex-col gap-6">
                    <p className="text-sm text-slate-500 font-medium text-center">
                        Need a business account?{" "}
                        <Link href="/signup" className="text-teal-600 font-black hover:underline transition-all">
                            Register now
                        </Link>
                    </p>


                </CardFooter>
            </Card>
        </div>
    );
}
