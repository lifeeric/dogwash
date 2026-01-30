"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
    User,
    Mail,
    Camera,
    Shield,
    Lock,
    Loader2,
    CheckCircle2,
    AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { Database } from "@/types/database.types";

export default function ProfilePage() {
    const [profile, setProfile] = useState<Database["public"]["Tables"]["profiles"]["Row"] | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const supabase = createClient();
    const { toast } = useToast();

    const fetchProfile = useCallback(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

        if (error) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        } else {
            setProfile(data);
        }
        setIsLoading(false);
    }, [supabase, toast]);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!profile) return;
        setIsSaving(true);
        try {
            const updatePayload: Database["public"]["Tables"]["profiles"]["Update"] = {
                full_name: profile.full_name,
                updated_at: new Date().toISOString()
            };
            const { error } = await supabase
                .from("profiles")
                .update(updatePayload)
                .eq("id", profile.id);

            if (error) throw error;
            toast({ title: "Profile Updated", description: "Your changes have been saved successfully." });
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Unknown error";
            toast({ variant: "destructive", title: "Update Failed", description: message });
        } finally {
            setIsSaving(false);
        }
    };

    const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !profile) return;

        setIsUploading(true);
        try {
            const fileExt = file.name.split('.').pop();
            const filePath = `${profile.id}/${Math.random()}.${fileExt}`;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            const { error: updateError } = await supabase
                .from("profiles")
                .update({ avatar_url: publicUrl })
                .eq("id", profile.id);

            if (updateError) throw updateError;

            setProfile({ ...profile, avatar_url: publicUrl });
            toast({ title: "Avatar Updated", description: "Your new profile picture is live." });
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Unknown error";
            toast({ variant: "destructive", title: "Upload Failed", description: message });
        } finally {
            setIsUploading(false);
        }
    };

    const handlePasswordReset = async () => {
        if (!profile) return;
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(profile.email, {
                redirectTo: `${window.location.origin}/dashboard/settings?reset=true`,
            });
            if (error) throw error;
            toast({ title: "Reset Email Sent", description: "Check your inbox for a magic link to change your password." });
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Unknown error";
            toast({ variant: "destructive", title: "Reset Failed", description: message });
        }
    };

    if (isLoading) {
        return (
            <div className="flex h-96 items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="flex h-96 items-center justify-center text-slate-400">
                Unable to load profile.
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Account Profile</h1>
                    <p className="text-slate-500 mt-1">Manage your identity and security settings.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Avatar & Identity Card */}
                <Card className="lg:col-span-1 rounded-[2.5rem] border-none shadow-sm bg-white overflow-hidden self-start">
                    <CardHeader className="p-8 text-center pb-0">
                        <div className="relative inline-block mx-auto">
                            <div className="w-32 h-32 rounded-[2.5rem] bg-slate-100 overflow-hidden relative group border-4 border-white shadow-xl">
                                {profile.avatar_url ? (
                                    <Image
                                        src={profile.avatar_url}
                                        alt={profile.full_name || "User"}
                                        fill
                                        className="object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                                        <User className="w-12 h-12" />
                                    </div>
                                )}
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                    className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-xs font-bold gap-2"
                                >
                                    {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-6 h-6" />}
                                    Change Photo
                                </button>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleAvatarUpload}
                                />
                            </div>
                            <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-teal-500 rounded-2xl flex items-center justify-center text-white border-4 border-white shadow-lg">
                                <Shield className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-4">
                            <CardTitle className="text-xl font-bold">{profile.full_name || "Mysterious User"}</CardTitle>
                            <Badge className="mt-2 bg-slate-100 text-slate-600 hover:bg-slate-100 border-none capitalize px-3">
                                {profile.role}
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="p-8 space-y-4">
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                            <Mail className="w-4 h-4" />
                            {profile.email}
                        </div>
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                            <CheckCircle2 className="w-4 h-4 text-teal-500" />
                            Member since {new Date(profile.created_at).toLocaleDateString()}
                        </div>
                    </CardContent>
                </Card>

                {/* Profile Edit Card */}
                <div className="lg:col-span-2 space-y-6">
                    <Card className="rounded-[2.5rem] border-none shadow-sm bg-white overflow-hidden">
                        <CardHeader className="p-8 border-b border-slate-50">
                            <CardTitle className="text-xl font-bold">Personal Details</CardTitle>
                            <CardDescription>Update your names and contact handles.</CardDescription>
                        </CardHeader>
                        <CardContent className="p-8">
                            <form onSubmit={handleUpdateProfile} className="space-y-6">
                                <div className="space-y-2">
                                    <Label htmlFor="full_name" className="text-xs font-bold uppercase text-slate-400 tracking-widest pl-1">Display Name</Label>
                                    <Input
                                        id="full_name"
                                        value={profile.full_name || ""}
                                        onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                                        className="h-14 rounded-2xl border-slate-100 bg-slate-50 focus:bg-white transition-all text-lg"
                                        placeholder="e.g. John Wick"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email" className="text-xs font-bold uppercase text-slate-400 tracking-widest pl-1">Email Address</Label>
                                    <Input
                                        id="email"
                                        value={profile.email}
                                        disabled
                                        className="h-14 rounded-2xl border-slate-100 bg-slate-50 opacity-60 cursor-not-allowed"
                                    />
                                    <p className="text-[10px] text-slate-400 pl-1 italic">Email cannot be changed through the dashboard for security.</p>
                                </div>
                                <Button
                                    type="submit"
                                    disabled={isSaving}
                                    className="w-full h-14 bg-slate-900 border-none hover:bg-black text-white rounded-2xl text-lg font-bold shadow-lg shadow-black/10"
                                >
                                    {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : "Save Profile Changes"}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <Card className="rounded-[2.5rem] border-none shadow-sm bg-white overflow-hidden border-2 border-red-50/50">
                        <CardHeader className="p-8 flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-xl font-bold">Security & Password</CardTitle>
                                <CardDescription>Update your password</CardDescription>
                            </div>
                            <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center text-red-500">
                                <Lock className="w-6 h-6" />
                            </div>
                        </CardHeader>
                        <CardContent className="px-8 pb-8">
                            <div className="flex items-center gap-4 p-6 bg-slate-50 rounded-[2rem]">
                                <AlertCircle className="w-8 h-8 text-slate-400" />
                                <div className="flex-1">
                                    <p className="font-bold text-slate-900">Change Password</p>
                                    <p className="text-xs text-slate-500">We&apos;ll send you a secure link to reset your password.</p>
                                </div>
                                <Button
                                    variant="outline"
                                    onClick={handlePasswordReset}
                                    className="rounded-xl border-slate-200 hover:bg-white transition-all"
                                >
                                    Send link
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
