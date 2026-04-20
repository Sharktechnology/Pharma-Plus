import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getListUsersQueryOptions,
  getListUsersQueryKey,
  getListBranchesQueryOptions,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

function UserForm({ initial, onSave, onCancel, branches }: any) {
  const [form, setForm] = useState({
    username: initial?.username ?? "",
    password: "",
    fullName: initial?.fullName ?? "",
    role: initial?.role ?? "cashier",
    branchId: initial?.branchId ?? null,
    isActive: initial?.isActive ?? true,
  });
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Full Name *</Label>
          <Input value={form.fullName} onChange={e => set("fullName", e.target.value)} className="h-8 text-sm" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Username *</Label>
          <Input value={form.username} onChange={e => set("username", e.target.value)} className="h-8 text-sm" disabled={!!initial} />
        </div>
        <div className="space-y-1 col-span-2">
          <Label className="text-xs">{initial ? "New Password (blank = keep)" : "Password *"}</Label>
          <Input type="password" value={form.password} onChange={e => set("password", e.target.value)} className="h-8 text-sm" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Role *</Label>
          <Select value={form.role} onValueChange={v => set("role", v)}>
            <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="manager">Manager</SelectItem>
              <SelectItem value="cashier">Cashier</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Branch</Label>
          <Select value={form.branchId ? String(form.branchId) : "none"} onValueChange={v => set("branchId", v === "none" ? null : parseInt(v))}>
            <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="All branches" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">All Branches</SelectItem>
              {(branches ?? []).map((b: any) => <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={form.isActive} onCheckedChange={v => set("isActive", v)} />
        <Label className="text-xs">Active</Label>
      </div>
      <div className="flex gap-2 pt-1">
        <Button variant="outline" onClick={onCancel} size="sm">Cancel</Button>
        <Button onClick={() => onSave(form)} size="sm" className="bg-teal-600 hover:bg-teal-700">Save User</Button>
      </div>
    </div>
  );
}

const ROLE_COLORS: Record<string, string> = {
  admin: "text-red-700 border-red-300 bg-red-50",
  manager: "text-amber-700 border-amber-300 bg-amber-50",
  cashier: "text-teal-700 border-teal-300 bg-teal-50",
};

export default function UsersPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useQuery(getListUsersQueryOptions());
  const { data: branches } = useQuery(getListBranchesQueryOptions());
  const createMutation = useCreateUser();
  const updateMutation = useUpdateUser();
  const deleteMutation = useDeleteUser();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });

  const handleSave = (form: any) => {
    const data = { ...form };
    if (!data.password) delete data.password;
    if (editing) {
      updateMutation.mutate({ id: editing.id, data }, {
        onSuccess: () => { toast({ title: "User updated" }); invalidate(); setDialogOpen(false); },
        onError: () => toast({ title: "Error", variant: "destructive" })
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => { toast({ title: "User created" }); invalidate(); setDialogOpen(false); },
        onError: () => toast({ title: "Error", variant: "destructive" })
      });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this user?")) return;
    deleteMutation.mutate({ id }, {
      onSuccess: () => { toast({ title: "Deleted" }); invalidate(); },
      onError: () => toast({ title: "Error", variant: "destructive" })
    });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Users</h1>
          <p className="text-sm text-muted-foreground">{users?.length ?? 0} users</p>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="bg-teal-600 hover:bg-teal-700">Add User</Button>
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Name</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Username</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Role</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Branch</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Status</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</td></tr>}
            {!isLoading && (users ?? []).length === 0 && <tr><td colSpan={6} className="text-center py-8 text-muted-foreground">No users found</td></tr>}
            {(users ?? []).map(u => (
              <tr key={u.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-3 py-2.5 font-medium text-sm">{u.fullName}</td>
                <td className="px-3 py-2.5 font-mono text-sm text-muted-foreground">{u.username}</td>
                <td className="px-3 py-2.5">
                  <Badge variant="outline" className={`text-xs ${ROLE_COLORS[u.role] ?? ""}`}>{u.role}</Badge>
                </td>
                <td className="px-3 py-2.5 text-sm text-muted-foreground">{u.branchName ?? "All Branches"}</td>
                <td className="px-3 py-2.5">
                  <Badge variant="outline" className={`text-xs ${u.isActive ? "text-green-700 border-green-300 bg-green-50" : "text-muted-foreground"}`}>
                    {u.isActive ? "Active" : "Inactive"}
                  </Badge>
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { setEditing(u); setDialogOpen(true); }}>Edit</Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive hover:text-destructive" onClick={() => handleDelete(u.id)}>Delete</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit User" : "Add User"}</DialogTitle>
          </DialogHeader>
          <UserForm initial={editing} onSave={handleSave} onCancel={() => setDialogOpen(false)} branches={branches} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
