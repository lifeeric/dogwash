"use client";

import { useCallback, useEffect, useState } from "react";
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
    RefreshCw,
    Download,
    UserPlus,
    XCircle,
    UserCircle
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { Database } from "@/types/database.types";
import { useToast } from "@/hooks/use-toast";
import QRCode from "qrcode";
import Image from "next/image";
import { getMachineStatus } from "@/lib/machine-utils";

type MachineWithProfile = Database['public']['Tables']['machines']['Row'] & {
    profiles: {
        full_name: string | null;
        email: string;
    } | null;
    machine_assignments: {
        user_id: string;
        profiles: {
            full_name: string | null;
            email: string;
        } | null;
    }[];
};

type ContractorProfile = {
    id: string;
    full_name: string | null;
    email: string;
};

type OwnerProfile = Pick<Database["public"]["Tables"]["profiles"]["Row"], "id">;
type MachineInsert = Database["public"]["Tables"]["machines"]["Insert"];
type DeviceKeyInsert = Database["public"]["Tables"]["device_keys"]["Insert"];

export default function AdminMachinesPage() {
    const [machines, setMachines] = useState<MachineWithProfile[]>([]);
    const [contractors, setContractors] = useState<ContractorProfile[]>([]);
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

    const fetchMachines = useCallback(async () => {
        setIsLoading(true);
        const { data, error } = await supabase
            .from("machines")
            .select(`
                *,
                profiles:owner_id (full_name, email),
                machine_assignments (
                    user_id,
                    profiles:user_id (full_name, email)
                )
            `)
            .order("created_at", { ascending: false });

        if (error) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        } else {
            setMachines((data as any[] || []).map(m => ({
                ...m,
                machine_assignments: m.machine_assignments || []
            })));
        }
        setIsLoading(false);
    }, [supabase, toast]);

    const fetchContractors = useCallback(async () => {
        const { data, error } = await supabase
            .from("profiles")
            .select("id, full_name, email")
            .eq("role", "contractor");

        if (error) {
            console.error("Error fetching contractors:", error);
        } else {
            setContractors(data || []);
        }
    }, [supabase]);

    useEffect(() => {
        fetchMachines();
        fetchContractors();
    }, [fetchMachines, fetchContractors]);

    const handleCreateMachine = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsCreating(true);

        try {
            const { data: owner, error: ownerError } = await supabase
                .from("profiles")
                .select("id")
                .eq("email", newMachine.owner_email)
                .single();

            const ownerRow = owner as OwnerProfile | null;
            if (ownerError || !ownerRow) {
                toast({
                    variant: "destructive",
                    title: "Error",
                    description: "Owner not found. Please provide a valid tenant email."
                });
                setIsCreating(false);
                return;
            }

            const machineInsert: MachineInsert = {
                name: newMachine.name,
                owner_id: ownerRow.id,
                price_self_serve: newMachine.price_self_serve,
                price_service: newMachine.price_service,
                status: "offline"
            };

            const { data: machine, error: machineError } = await supabase
                .from("machines")
                .insert(machineInsert)
                .select()
                .single();

            if (machineError) {
                toast({ variant: "destructive", title: "Error", description: machineError.message });
            } else if (machine) {
                const keyValue = `pk_device_${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`;
                const keyInsert: DeviceKeyInsert = {
                    machine_id: machine.id,
                    key_value: keyValue
                };
                await supabase
                    .from("device_keys")
                    .insert(keyInsert);

                toast({ title: "Success", description: "Machine provisioned successfully!" });
                fetchMachines();
                setIsCreating(false);
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "An unexpected error occurred.";
            toast({ variant: "destructive", title: "Error", description: message });
            setIsCreating(false);
        }
    };

    const handleAssignContractor = async (machineId: string, contractorId: string, action: 'ASSIGN' | 'UNASSIGN') => {
        try {
            const response = await fetch("/api/admin/assign-contractor", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ machineId, contractorId, action }),
            });
            const data = await response.json();

            if (data.success) {
                toast({ title: action === 'ASSIGN' ? "Assignment Success" : "Assignment Removed" });
                fetchMachines();
            } else {
                toast({ variant: "destructive", title: "Action Failed", description: data.error });
            }
        } catch (error: unknown) {
            toast({ variant: "destructive", title: "Error", description: "Network error." });
        }
    };

    const [selectedKeyMachine, setSelectedKeyMachine] = useState<MachineWithProfile | null>(null);
    const [machineKey, setMachineKey] = useState<string | null>(null);
    const [isKeyLoading, setIsKeyLoading] = useState(false);
    const [isKeyDialogOpen, setIsKeyDialogOpen] = useState(false);

    const handleViewKey = async (machine: MachineWithProfile) => {
        setSelectedKeyMachine(machine);
        setIsKeyDialogOpen(true);
        setIsKeyLoading(true);
        setMachineKey(null);

        try {
            const response = await fetch(`/api/admin/device-key?machineId=${machine.id}`);
            const data = await response.json();
            if (data.key) {
                setMachineKey(data.key);
            } else {
                toast({ variant: "destructive", title: "Key Error", description: data.error || "Failed to fetch key." });
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Could not connect to API.";
            toast({ variant: "destructive", title: "Error", description: message });
        } finally {
            setIsKeyLoading(false);
        }
    };

    const handleRotateKey = async () => {
        if (!selectedKeyMachine || !confirm("Are you sure? This will immediately disconnect the device using the old key.")) return;

        setIsKeyLoading(true);
        try {
            const response = await fetch("/api/admin/device-key", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ machineId: selectedKeyMachine.id }),
            });
            const data = await response.json();
            if (data.key) {
                setMachineKey(data.key);
                toast({ title: "Key Rotated", description: "New API key generated successfully." });
            } else {
                toast({ variant: "destructive", title: "Rotation Failed", description: data.error });
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Could not rotate key.";
            toast({ variant: "destructive", title: "Error", description: message });
        } finally {
            setIsKeyLoading(false);
        }
    };

    const [selectedQrMachine, setSelectedQrMachine] = useState<MachineWithProfile | null>(null);
    const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
    const [isQrDialogOpen, setIsQrDialogOpen] = useState(false);

    const handleViewQr = async (machine: MachineWithProfile) => {
        setSelectedQrMachine(machine);
        setIsQrDialogOpen(true);
        try {
            const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (typeof window !== "undefined" ? window.location.origin : "");
            const machineUrl = `${baseUrl}/machine/${machine.id}`;
            const url = await QRCode.toDataURL(machineUrl, {
                width: 400,
                margin: 2,
                color: {
                    dark: "#0f172a",
                    light: "#ffffff"
                }
            });
            setQrDataUrl(url);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Failed to generate QR code.";
            toast({ variant: "destructive", title: "QR Error", description: message });
        }
    };

    // Assign Dialog State
    const [selectedAssignMachine, setSelectedAssignMachine] = useState<MachineWithProfile | null>(null);
    const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);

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
                ) : (
                    <Table>
                        <TableHeader className="bg-slate-50/50">
                            <TableRow className="hover:bg-transparent border-slate-100">
                                <TableHead className="font-bold text-slate-900 py-6 pl-8">Machine Unit</TableHead>
                                <TableHead className="font-bold text-slate-900">Owner & Groomers</TableHead>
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
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <UserCircle className="w-3 h-3 text-slate-400" />
                                                <p className="text-xs font-bold text-slate-700 uppercase tracking-tighter">Owner: {machine.profiles?.full_name || machine.profiles?.email}</p>
                                            </div>
                                            <div className="flex flex-wrap gap-1">
                                                {machine.machine_assignments?.map((a) => (
                                                    <Badge key={a.user_id} variant="secondary" className="text-[10px] font-bold bg-blue-50 text-blue-600 border-none rounded-lg">
                                                        {a.profiles?.full_name || 'Groomer'}
                                                    </Badge>
                                                ))}
                                                {machine.machine_assignments?.length === 0 && (
                                                    <p className="text-[10px] text-slate-400 font-medium">No groomers assigned</p>
                                                )}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        {getMachineStatus(machine.last_sync, machine.status) === "online" ? (
                                            <Badge className="bg-green-100 text-green-700 hover:bg-green-100 rounded-lg px-2 shadow-none border-none">
                                                <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5 animate-pulse" />
                                                Online
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-red-500 border-red-200 bg-red-50 rounded-lg px-2">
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
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => {
                                                    setSelectedAssignMachine(machine);
                                                    setIsAssignDialogOpen(true);
                                                }}
                                                className="text-slate-400 hover:text-blue-600 rounded-xl hover:bg-blue-50"
                                                title="Assign Groomer"
                                            >
                                                <UserPlus className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleViewKey(machine)}
                                                className="text-slate-400 hover:text-teal-600 rounded-xl hover:bg-teal-50"
                                            >
                                                <Key className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleViewQr(machine)}
                                                className="text-slate-400 hover:text-blue-600 rounded-xl hover:bg-blue-50"
                                            >
                                                <QrCode className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </div>

            {/* Assign Groomer Dialog */}
            <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
                <DialogContent className="rounded-[2rem] sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold">Assign Groomer</DialogTitle>
                        <DialogDescription>
                            Link a groomer (contractor) to <strong>{selectedAssignMachine?.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-6 space-y-4">
                        <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Available Groomers</Label>
                        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                            {contractors.length === 0 ? (
                                <p className="text-sm text-slate-400 text-center py-4">No contractors found.</p>
                            ) : (
                                contractors.map((c) => {
                                    const isAssigned = selectedAssignMachine?.machine_assignments?.some(a => a.user_id === c.id);

                                    return (
                                        <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 group transition-all hover:border-blue-200">
                                            <div>
                                                <p className="text-sm font-bold text-slate-900">{c.full_name || 'Unnamed'}</p>
                                                <p className="text-[10px] text-slate-500">{c.email}</p>
                                            </div>
                                            {isAssigned ? (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg px-2 font-bold text-[10px] uppercase"
                                                    onClick={() => handleAssignContractor(selectedAssignMachine!.id, c.id, 'UNASSIGN')}
                                                >
                                                    <XCircle className="w-3 h-3 mr-1" /> Remove
                                                </Button>
                                            ) : (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg px-2 font-bold text-[10px] uppercase"
                                                    onClick={() => handleAssignContractor(selectedAssignMachine!.id, c.id, 'ASSIGN')}
                                                >
                                                    <Plus className="w-3 h-3 mr-1" /> Link Unit
                                                </Button>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setIsAssignDialogOpen(false)}
                            className="w-full rounded-xl h-12"
                        >
                            Done
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Device Key Dialog */}
            <Dialog open={isKeyDialogOpen} onOpenChange={setIsKeyDialogOpen}>
                <DialogContent className="rounded-[2rem] sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold">Device API Key</DialogTitle>
                        <DialogDescription>
                            Use this key to authenticate the physical ESP32 for <strong>{selectedKeyMachine?.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-6">
                        <Label className="text-xs font-bold uppercase text-slate-400 tracking-widest">Active API Key (x-device-key)</Label>
                        <div className="mt-2 p-4 bg-slate-900 rounded-xl font-mono text-sm text-teal-400 break-all relative group">
                            {isKeyLoading ? (
                                <div className="flex items-center gap-2 text-slate-500">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Fetching secure key...
                                </div>
                            ) : (
                                machineKey || "No active key found"
                            )}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-3 italic">
                            Keep this key secret. Any device with this key can control the machine.
                        </p>
                    </div>

                    <DialogFooter className="flex flex-col sm:flex-row gap-3">
                        <Button
                            variant="outline"
                            onClick={() => setIsKeyDialogOpen(false)}
                            className="rounded-xl h-12 flex-1"
                        >
                            Close
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleRotateKey}
                            disabled={isKeyLoading}
                            className="rounded-xl h-12 flex-1 font-bold"
                        >
                            {isKeyLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><RefreshCw className="w-4 h-4 mr-2" /> Rotate Key</>}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* QR Code Dialog */}
            <Dialog open={isQrDialogOpen} onOpenChange={setIsQrDialogOpen}>
                <DialogContent className="rounded-[2rem] sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold">Activation QR Code</DialogTitle>
                        <DialogDescription>
                            Scan this code with a smartphone to activate <strong>{selectedQrMachine?.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-8 flex flex-col items-center justify-center">
                        <div className="p-4 bg-white rounded-[2rem] shadow-inner border border-slate-100">
                            {qrDataUrl ? (
                                <Image
                                    src={qrDataUrl}
                                    alt="Machine activation QR code"
                                    width={256}
                                    height={256}
                                    className="w-64 h-64 rounded-xl"
                                    unoptimized
                                />
                            ) : (
                                <div className="w-64 h-64 flex items-center justify-center text-slate-400">
                                    <Loader2 className="w-10 h-10 animate-spin" />
                                </div>
                            )}
                        </div>
                        <p className="mt-6 text-sm font-bold text-slate-900 truncate max-w-full px-4">
                            ID: {selectedQrMachine?.id}
                        </p>
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mt-1">
                            Physical Machine Tag Required
                        </p>
                    </div>

                    <DialogFooter>
                        <Button
                            onClick={() => {
                                const link = document.createElement('a');
                                link.download = `QR-${selectedQrMachine?.name}.png`;
                                link.href = qrDataUrl || '';
                                link.click();
                            }}
                            className="w-full bg-slate-900 hover:bg-black text-white rounded-xl h-12 font-bold"
                        >
                            <Download className="w-4 h-4 mr-2" />
                            Download QR Image
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
