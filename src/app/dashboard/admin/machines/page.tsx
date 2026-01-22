"use client";

import { useState, useEffect } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Plus,
    Monitor,
    Trash2,
    Key,
    QrCode,
    Loader2,
    RefreshCw
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { Database } from "@/types/database.types";
import { useToast } from "@/hooks/use-toast";

type MachineWithProfile = Database['public']['Tables']['machines']['Row'] & {
    profiles: {
        full_name: string | null;
        email: string;
    } | null;
};

export default function AdminMachinesPage() {
    const [machines, setMachines] = useState<MachineWithProfile[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [newMachine, setNewMachine] = useState({
        name: "",
        owner_email: "",
        price_self_serve: 15,
        price_service: 35
    });

    const supabase = createClient();
    const { toast } = useToast();

    const fetchMachines = async () => {
        setIsLoading(true);
        const { data, error } = await supabase
            .from("machines")
            .select(`
                *,
                profiles:owner_id (full_name, email)
            `)
            .order("created_at", { ascending: false });

        if (error) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        } else {
            setMachines((data as any) || []);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        fetchMachines();
    }, []);

    const handleCreateMachine = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsCreating(true);

        try {
            // 1. Find the owner profile by email
            const { data: owner, error: ownerError } = await supabase
                .from("profiles")
                .select("id")
                .eq("email", newMachine.owner_email)
                .single();

            if (ownerError || !owner) {
                toast({
                    variant: "destructive",
                    title: "Error",
                    description: "Owner not found. Please provide a valid tenant email."
                });
                setIsCreating(false);
                return;
            }

            // 2. Create the machine
            const { data: machine, error: machineError } = await supabase
                .from("machines")
                .insert({
                    name: newMachine.name,
                    owner_id: owner.id,
                    price_self_serve: newMachine.price_self_serve,
                    price_service: newMachine.price_service,
                    status: "offline"
                })
                .select()
                .single();

            if (machineError) {
                toast({ variant: "destructive", title: "Error", description: machineError.message });
            } else if (machine) {
                // 3. Generate a device key
                const keyValue = `pk_device_${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`;
                await supabase
                    .from("device_keys")
                    .insert({
                        machine_id: machine.id,
                        key_value: keyValue
                    });

                toast({ title: "Success", description: "Machine provisioned successfully!" });
                fetchMachines();
                setIsCreating(false);
            }
        } catch (err) {
            toast({ variant: "destructive", title: "Error", description: "An unexpected error occurred." });
            setIsCreating(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Fleet Management</h1>
                    <p className="text-slate-500 mt-1">Provision and manage all IoT dog wash units.</p>
                </div>

                <Dialog>
                    <DialogTrigger asChild>
                        <Button className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-lg shadow-teal-600/20 px-6 font-bold">
                            <Plus className="w-4 h-4 mr-2" />
                            Provision Unit
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="rounded-[2rem] sm:max-w-[425px]">
                        <form onSubmit={handleCreateMachine}>
                            <DialogHeader>
                                <DialogTitle className="text-2xl font-bold">New Machine Unit</DialogTitle>
                                <DialogDescription>
                                    Enter the details to register a new hardware unit on the platform.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-6 py-6">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Machine Name</Label>
                                    <Input
                                        id="name"
                                        value={newMachine.name}
                                        onChange={(e) => setNewMachine({ ...newMachine, name: e.target.value })}
                                        placeholder="Broadway Station"
                                        required
                                        className="rounded-xl bg-slate-50 border-none h-12"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="owner">Owner Email (Tenant)</Label>
                                    <Input
                                        id="owner"
                                        value={newMachine.owner_email}
                                        onChange={(e) => setNewMachine({ ...newMachine, owner_email: e.target.value })}
                                        placeholder="tenant@example.com"
                                        required
                                        className="rounded-xl bg-slate-50 border-none h-12"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="price_ss">Price Self-Serve ($)</Label>
                                        <Input
                                            id="price_ss"
                                            type="number"
                                            value={newMachine.price_self_serve}
                                            onChange={(e) => setNewMachine({ ...newMachine, price_self_serve: parseInt(e.target.value) })}
                                            className="rounded-xl bg-slate-50 border-none h-12"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="price_dfy">Price Service ($)</Label>
                                        <Input
                                            id="price_dfy"
                                            type="number"
                                            value={newMachine.price_service}
                                            onChange={(e) => setNewMachine({ ...newMachine, price_service: parseInt(e.target.value) })}
                                            className="rounded-xl bg-slate-50 border-none h-12"
                                        />
                                    </div>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button
                                    type="submit"
                                    disabled={isCreating}
                                    className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl h-12 font-bold"
                                >
                                    {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Generate API Credentials"}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
                {isLoading ? (
                    <div className="p-20 flex flex-col items-center justify-center text-slate-400 gap-4">
                        <RefreshCw className="w-10 h-10 animate-spin" />
                        <p className="font-medium">Loading fleet data...</p>
                    </div>
                ) : machines.length === 0 ? (
                    <div className="p-20 flex flex-col items-center justify-center text-slate-400 gap-4">
                        <Monitor className="w-16 h-16 opacity-20" />
                        <p className="font-medium text-lg text-slate-500">No machines provisioned yet.</p>
                        <p className="text-sm">Click the button above to register your first hardware unit.</p>
                    </div>
                ) : (
                    <Table>
                        <TableHeader className="bg-slate-50/50">
                            <TableRow className="hover:bg-transparent border-slate-100">
                                <TableHead className="font-bold text-slate-900 py-6 pl-8">Machine Unit</TableHead>
                                <TableHead className="font-bold text-slate-900">Owner</TableHead>
                                <TableHead className="font-bold text-slate-900 text-center">Status</TableHead>
                                <TableHead className="font-bold text-slate-900">Pricing</TableHead>
                                <TableHead className="font-bold text-slate-900 text-right pr-8">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {machines.map((machine) => (
                                <TableRow key={machine.id} className="border-slate-100 group transition-colors hover:bg-slate-50/50">
                                    <TableCell className="py-6 pl-8">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-500 group-hover:bg-teal-100 group-hover:text-teal-600 transition-colors">
                                                <Monitor className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-900">{machine.name}</p>
                                                <p className="text-xs text-slate-500 font-mono">{machine.id}</p>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <p className="text-sm font-medium text-slate-700">{machine.profiles?.full_name}</p>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        {machine.status === "online" ? (
                                            <Badge className="bg-green-100 text-green-700 hover:bg-green-100 rounded-lg px-2 shadow-none border-none">
                                                <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5 animate-pulse" />
                                                Online
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-slate-500 border-slate-200 rounded-lg px-2">
                                                Offline
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="text-sm">
                                            <p className="font-bold text-slate-900">${machine.price_self_serve} <span className="text-[10px] text-slate-400 font-normal uppercase">Self</span></p>
                                            <p className="font-bold tracking-tight text-teal-600 px-1 rounded bg-teal-50 inline-block mt-1">${machine.price_service} <span className="text-[10px] uppercase font-bold text-teal-600/70">Service</span></p>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right pr-8">
                                        <div className="flex items-center justify-end gap-2">
                                            <Button variant="ghost" size="icon" className="text-slate-400 hover:text-teal-600 rounded-xl hover:bg-teal-50">
                                                <Key className="w-4 h-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="text-slate-400 hover:text-blue-600 rounded-xl hover:bg-blue-50">
                                                <QrCode className="w-4 h-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="text-slate-400 hover:text-red-600 rounded-xl hover:bg-red-50">
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </div>
        </div>
    );
}
