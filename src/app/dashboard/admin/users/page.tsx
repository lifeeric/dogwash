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
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import {
    RefreshCw,
    Search,
    UserCog,
    Shield,
    User as UserIcon,
    HardHat,
    Store
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Database } from "@/types/database.types";

type Profile = Database['public']['Tables']['profiles']['Row'];
type Role = Profile["role"];
type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export default function AdminUsersPage() {
    const [users, setUsers] = useState<Profile[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState("");
    const supabase = createClient();
    const { toast } = useToast();

    const fetchUsers = useCallback(async () => {
        setIsLoading(true);
        const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .in("role", ["admin", "owner", "contractor", "customer"])
            .order("created_at", { ascending: false });

        if (error) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        } else {
            setUsers((data || []) as Profile[]);
        }
        setIsLoading(false);
    }, [supabase, toast]);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const handleRoleChange = async (userId: string, newRole: Role) => {
        const updatePayload: ProfileUpdate = { role: newRole };
        const { error } = await supabase
            .from("profiles")
            .update(updatePayload)
            .eq("id", userId);

        if (error) {
            toast({ variant: "destructive", title: "Update Failed", description: error.message });
        } else {
            toast({ title: "Role Updated", description: `User role changed to ${newRole}.` });
            fetchUsers();
        }
    };

    const filteredUsers = users.filter(user =>
        user.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase())
    );

    const getRoleIcon = (role: string) => {
        switch (role) {
            case 'admin': return <Shield className="w-4 h-4 text-purple-600" />;
            case 'owner': return <Store className="w-4 h-4 text-blue-600" />;
            case 'contractor': return <HardHat className="w-4 h-4 text-orange-600" />;
            default: return <UserIcon className="w-4 h-4 text-slate-400" />;
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">User Management</h1>
                    <p className="text-slate-500 mt-1">Manage platform roles and tenant access.</p>
                </div>
                <button
                    onClick={fetchUsers}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                    <RefreshCw className={`w-5 h-5 text-slate-400 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            <Card className="rounded-[2rem] border-none shadow-sm overflow-hidden bg-white">
                <CardHeader className="border-b border-slate-50">
                    <div className="flex items-center gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                placeholder="Search by name or email..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10 h-10 bg-slate-50 border-none rounded-xl"
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-50/50">
                            <TableRow className="hover:bg-transparent border-slate-50">
                                <TableHead className="font-bold py-4 pl-8">User Info</TableHead>
                                <TableHead className="font-bold">Joined</TableHead>
                                <TableHead className="font-bold">Current Role</TableHead>
                                <TableHead className="font-bold text-right pr-8">Manage Role</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array(5).fill(0).map((_, i) => (
                                    <TableRow key={i} className="animate-pulse">
                                        <TableCell colSpan={4} className="h-16 bg-slate-50/50" />
                                    </TableRow>
                                ))
                            ) : filteredUsers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-64 text-center text-slate-400">
                                        <UserCog className="w-12 h-12 mx-auto mb-4 opacity-10" />
                                        No users found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredUsers.map((user) => (
                                    <TableRow key={user.id} className="border-slate-50 group">
                                        <TableCell className="py-6 pl-8">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 font-bold">
                                                    {user.full_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-900">{user.full_name || 'No Name Set'}</p>
                                                    <p className="text-xs text-slate-500">{user.email}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-sm text-slate-500">
                                            {new Date(user.created_at).toLocaleDateString()}
                                        </TableCell>
                                        <TableCell>
                                            <Badge className={`
                                                flex items-center gap-1.5 w-fit
                                                ${user.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                                                    user.role === 'owner' ? 'bg-blue-100 text-blue-700' :
                                                        user.role === 'contractor' ? 'bg-orange-100 text-orange-700' :
                                                            'bg-slate-100 text-slate-700'} 
                                                border-none shadow-none rounded-lg px-2 py-0.5
                                            `}>
                                                {getRoleIcon(user.role)}
                                                <span className="capitalize">{user.role}</span>
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right pr-8">
                                            <Select
                                                defaultValue={user.role}
                                                onValueChange={(val) => handleRoleChange(user.id, val as Role)}
                                            >
                                                <SelectTrigger className="w-[140px] ml-auto rounded-xl bg-slate-50 border-none h-9 text-xs font-bold">
                                                    <SelectValue placeholder="Change Role" />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-xl shadow-xl border-slate-200">
                                                    <SelectItem value="contractor">Contractor</SelectItem>
                                                    <SelectItem value="owner">Tenant (Owner)</SelectItem>
                                                    <SelectItem value="admin">Super Admin</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
