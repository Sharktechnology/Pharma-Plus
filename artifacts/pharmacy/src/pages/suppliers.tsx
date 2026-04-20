import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getListSuppliersQueryOptions,
  getListSuppliersQueryKey,
  useCreateSupplier,
  useUpdateSupplier,
  useDeleteSupplier,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

function SupplierForm({ initial, onSave, onCancel }: any) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    contactName: initial?.contactName ?? "",
    phone: initial?.phone ?? "",
    email: initial?.email ?? "",
    address: initial?.address ?? "",
    notes: initial?.notes ?? "",
    isActive: initial?.isActive ?? true,
  });
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label className="text-xs">Company Name *</Label>
        <Input value={form.name} onChange={e => set("name", e.target.value)} className="h-8 text-sm" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Contact Person</Label>
          <Input value={form.contactName} onChange={e => set("contactName", e.target.value)} className="h-8 text-sm" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Phone</Label>
          <Input value={form.phone} onChange={e => set("phone", e.target.value)} className="h-8 text-sm" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Email</Label>
          <Input value={form.email} onChange={e => set("email", e.target.value)} className="h-8 text-sm" type="email" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Address</Label>
          <Input value={form.address} onChange={e => set("address", e.target.value)} className="h-8 text-sm" />
        </div>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Notes</Label>
        <Input value={form.notes} onChange={e => set("notes", e.target.value)} className="h-8 text-sm" />
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={form.isActive} onCheckedChange={v => set("isActive", v)} />
        <Label className="text-xs">Active</Label>
      </div>
      <div className="flex gap-2 pt-1">
        <Button variant="outline" onClick={onCancel} size="sm">Cancel</Button>
        <Button onClick={() => onSave(form)} size="sm" className="bg-teal-600 hover:bg-teal-700">Save Supplier</Button>
      </div>
    </div>
  );
}

export default function SuppliersPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: suppliers, isLoading } = useQuery(getListSuppliersQueryOptions());
  const createMutation = useCreateSupplier();
  const updateMutation = useUpdateSupplier();
  const deleteMutation = useDeleteSupplier();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListSuppliersQueryKey() });

  const handleSave = (form: any) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: form }, {
        onSuccess: () => { toast({ title: "Supplier updated" }); invalidate(); setDialogOpen(false); },
        onError: () => toast({ title: "Error", variant: "destructive" })
      });
    } else {
      createMutation.mutate({ data: form }, {
        onSuccess: () => { toast({ title: "Supplier created" }); invalidate(); setDialogOpen(false); },
        onError: () => toast({ title: "Error", variant: "destructive" })
      });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this supplier?")) return;
    deleteMutation.mutate({ id }, {
      onSuccess: () => { toast({ title: "Deleted" }); invalidate(); },
      onError: () => toast({ title: "Error", variant: "destructive" })
    });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Suppliers</h1>
          <p className="text-sm text-muted-foreground">{suppliers?.length ?? 0} suppliers</p>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="bg-teal-600 hover:bg-teal-700">Add Supplier</Button>
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Company</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Contact</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Phone</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Email</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Status</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</td></tr>}
            {!isLoading && (suppliers ?? []).length === 0 && <tr><td colSpan={6} className="text-center py-8 text-muted-foreground">No suppliers found</td></tr>}
            {(suppliers ?? []).map(s => (
              <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-3 py-2.5">
                  <p className="font-medium text-sm">{s.name}</p>
                  {s.address && <p className="text-xs text-muted-foreground truncate max-w-[180px]">{s.address}</p>}
                </td>
                <td className="px-3 py-2.5 text-sm">{s.contactName ?? "-"}</td>
                <td className="px-3 py-2.5 text-sm text-muted-foreground">{s.phone ?? "-"}</td>
                <td className="px-3 py-2.5 text-sm text-muted-foreground">{s.email ?? "-"}</td>
                <td className="px-3 py-2.5">
                  <Badge variant="outline" className={`text-xs ${s.isActive ? "text-green-700 border-green-300 bg-green-50" : "text-muted-foreground"}`}>
                    {s.isActive ? "Active" : "Inactive"}
                  </Badge>
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { setEditing(s); setDialogOpen(true); }}>Edit</Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive hover:text-destructive" onClick={() => handleDelete(s.id)}>Delete</Button>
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
            <DialogTitle>{editing ? "Edit Supplier" : "Add Supplier"}</DialogTitle>
          </DialogHeader>
          <SupplierForm initial={editing} onSave={handleSave} onCancel={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
