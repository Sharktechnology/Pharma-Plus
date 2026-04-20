import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getListBranchesQueryOptions,
  getListBranchesQueryKey,
  useCreateBranch,
  useUpdateBranch,
  useDeleteBranch,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

function BranchForm({ initial, onSave, onCancel }: any) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    address: initial?.address ?? "",
    phone: initial?.phone ?? "",
    isActive: initial?.isActive ?? true,
  });
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label className="text-xs">Branch Name *</Label>
        <Input value={form.name} onChange={e => set("name", e.target.value)} className="h-8 text-sm" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Address</Label>
        <Input value={form.address} onChange={e => set("address", e.target.value)} className="h-8 text-sm" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Phone</Label>
        <Input value={form.phone} onChange={e => set("phone", e.target.value)} className="h-8 text-sm" />
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={form.isActive} onCheckedChange={v => set("isActive", v)} />
        <Label className="text-xs">Active</Label>
      </div>
      <div className="flex gap-2 pt-1">
        <Button variant="outline" onClick={onCancel} size="sm">Cancel</Button>
        <Button onClick={() => onSave(form)} size="sm" className="bg-teal-600 hover:bg-teal-700">Save Branch</Button>
      </div>
    </div>
  );
}

export default function BranchesPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: branches, isLoading } = useQuery(getListBranchesQueryOptions());
  const createMutation = useCreateBranch();
  const updateMutation = useUpdateBranch();
  const deleteMutation = useDeleteBranch();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListBranchesQueryKey() });

  const handleSave = (form: any) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: form }, {
        onSuccess: () => { toast({ title: "Branch updated" }); invalidate(); setDialogOpen(false); },
        onError: () => toast({ title: "Error", variant: "destructive" })
      });
    } else {
      createMutation.mutate({ data: form }, {
        onSuccess: () => { toast({ title: "Branch created" }); invalidate(); setDialogOpen(false); },
        onError: () => toast({ title: "Error", variant: "destructive" })
      });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this branch?")) return;
    deleteMutation.mutate({ id }, {
      onSuccess: () => { toast({ title: "Deleted" }); invalidate(); },
      onError: () => toast({ title: "Error", variant: "destructive" })
    });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Branches</h1>
          <p className="text-sm text-muted-foreground">Multi-branch management</p>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="bg-teal-600 hover:bg-teal-700">Add Branch</Button>
      </div>

      {isLoading && <p className="text-muted-foreground text-sm">Loading...</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {(branches ?? []).map(b => (
          <div key={b.id} className="p-4 rounded-lg border border-border bg-card hover:border-teal-300 transition-colors">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold">{b.name}</p>
                <Badge variant="outline" className={`text-xs mt-1 ${b.isActive ? "text-green-700 border-green-300 bg-green-50" : "text-muted-foreground"}`}>
                  {b.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { setEditing(b); setDialogOpen(true); }}>Edit</Button>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive" onClick={() => handleDelete(b.id)}>Del</Button>
              </div>
            </div>
            {b.address && <p className="text-xs text-muted-foreground mt-2">{b.address}</p>}
            {b.phone && <p className="text-xs text-muted-foreground">{b.phone}</p>}
          </div>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Branch" : "Add Branch"}</DialogTitle>
          </DialogHeader>
          <BranchForm initial={editing} onSave={handleSave} onCancel={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
