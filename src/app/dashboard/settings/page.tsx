"use client";

import { useState } from "react";
import {
    Bell,
    Moon,
    Sun,
    Monitor,
    Globe,
    ShieldAlert,
    CreditCard,
    Smartphone,
    Layout
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function SettingsPage() {
    const { toast } = useToast();
    const [settings, setSettings] = useState({
        marketingEmails: false,
        securityAlerts: true,
        machineSyncNotifs: true,
        theme: 'light',
        language: 'english'
    });

    const handleToggle = (key: keyof typeof settings) => {
        setSettings(prev => ({ ...prev, [key]: !prev[key] }));
        toast({ title: "Preference Saved", description: "Your settings have been updated automatically." });
    };

    const handleThemeChange = (theme: string) => {
        setSettings(prev => ({ ...prev, theme }));
        toast({ title: "Theme Updated", description: `Switched to ${theme} mode.` });
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-12">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">System Settings</h1>
                    <p className="text-slate-500 mt-1">Configure your workspace and notification preferences.</p>
                </div>
            </div>

            <div className="grid gap-8">
                {/* Visual Preferences */}
                {/* <Card className="rounded-[2.5rem] border-none shadow-sm bg-white overflow-hidden">
                    <CardHeader className="p-8 border-b border-slate-50">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                                <Layout className="w-5 h-5" />
                            </div>
                            <div>
                                <CardTitle className="text-xl font-bold">Display Preferences</CardTitle>
                                <CardDescription>Customize how PetScrub looks on your device.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-8 space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {[
                                { id: 'light', icon: Sun, label: 'Light Mode' },
                                { id: 'dark', icon: Moon, label: 'Dark Mode' },
                                { id: 'system', icon: Monitor, label: 'System' },
                            ].map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => handleThemeChange(t.id)}
                                    className={`p-6 rounded-[2rem] border-2 transition-all flex flex-col items-center gap-3 ${settings.theme === t.id
                                        ? "border-blue-600 bg-blue-50/50 text-blue-700"
                                        : "border-slate-50 bg-slate-50 hover:bg-slate-100 text-slate-400"
                                        }`}
                                >
                                    <t.icon className="w-6 h-6" />
                                    <span className="font-bold text-sm">{t.label}</span>
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center justify-between p-6 bg-slate-50 rounded-[2rem]">
                            <div className="flex items-center gap-4">
                                <Globe className="w-6 h-6 text-slate-400" />
                                <div>
                                    <p className="font-bold text-slate-900">Platform Language</p>
                                    <p className="text-xs text-slate-500">Currently set to English (United States)</p>
                                </div>
                            </div>
                            <Button variant="ghost" className="rounded-xl font-bold text-blue-600">Change</Button>
                        </div>
                    </CardContent>
                </Card> */}

                {/* Notification Center */}
                {/* <Card className="rounded-[2.5rem] border-none shadow-sm bg-white overflow-hidden">
                    <CardHeader className="p-8 border-b border-slate-50">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center text-teal-600">
                                <Bell className="w-5 h-5" />
                            </div>
                            <div>
                                <CardTitle className="text-xl font-bold">Notification Center</CardTitle>
                                <CardDescription>Select which events trigger an alert.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-8 space-y-6">
                        <div className="flex items-center justify-between group">
                            <div className="space-y-1">
                                <Label className="text-base font-bold text-slate-900">Marketing & News</Label>
                                <p className="text-xs text-slate-500">Receive tips on fleet management and new feature updates.</p>
                            </div>
                            <Switch
                                checked={settings.marketingEmails}
                                onCheckedChange={() => handleToggle('marketingEmails')}
                                className="data-[state=checked]:bg-teal-600"
                            />
                        </div>

                        <hr className="border-slate-50" />

                        <div className="flex items-center justify-between group">
                            <div className="space-y-1">
                                <Label className="text-base font-bold text-slate-900">Security Alerts</Label>
                                <p className="text-xs text-slate-500">Get notified about unauthorized logins and password changes.</p>
                            </div>
                            <Switch
                                checked={settings.securityAlerts}
                                onCheckedChange={() => handleToggle('securityAlerts')}
                                className="data-[state=checked]:bg-teal-600"
                            />
                        </div>

                        <hr className="border-slate-50" />

                        <div className="flex items-center justify-between group">
                            <div className="space-y-1">
                                <Label className="text-base font-bold text-slate-900">Machine Connectivity</Label>
                                <p className="text-xs text-slate-500">Alert me when a machine unit goes offline for more than 30 minutes.</p>
                            </div>
                            <Switch
                                checked={settings.machineSyncNotifs}
                                onCheckedChange={() => handleToggle('machineSyncNotifs')}
                                className="data-[state=checked]:bg-teal-600"
                            />
                        </div>
                    </CardContent>
                </Card> */}

                {/* Integrations & Extensions */}
                <Card className="rounded-[2.5rem] border-none shadow-sm bg-slate-900 text-white overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/10 blur-[100px] rounded-full" />
                    <CardHeader className="p-8 border-b border-white/5">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center text-teal-400">
                                <ShieldAlert className="w-5 h-5" />
                            </div>
                            <div>
                                <CardTitle className="text-xl font-bold">API & Integrations</CardTitle>
                                <CardDescription className="text-slate-400">Connect PetScrub to third-party services.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-8 grid md:grid-cols-2 gap-4">
                        <div className="p-6 bg-white/5 rounded-[2rem] border border-white/10 hover:bg-white/10 transition-colors cursor-pointer group">
                            <div className="flex items-center justify-between mb-4">
                                <CreditCard className="w-6 h-6 text-slate-400 group-hover:text-white" />
                                <Badge className="bg-teal-500/20 text-teal-400 border-none">Active</Badge>
                            </div>
                            <p className="font-bold">Stripe Connect</p>
                            <p className="text-xs text-slate-500 mt-1">Manage your merchant account.</p>
                        </div>

                        <div className="p-6 bg-white/5 rounded-[2rem] border border-white/10 hover:bg-white/10 transition-colors cursor-pointer group opacity-50">
                            <div className="flex items-center justify-between mb-4">
                                <Smartphone className="w-6 h-6 text-slate-400" />
                                <Badge variant="outline" className="border-white/20 text-white/40">Coming Soon</Badge>
                            </div>
                            <p className="font-bold">SMS Gateways</p>
                            <p className="text-xs text-slate-500 mt-1">Twilio & Vonage integrations.</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
