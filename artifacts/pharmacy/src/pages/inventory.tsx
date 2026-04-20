import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getListInventoryMovementsQueryOptions,
  getListInventoryMovementsQueryKey,
  getListProductsQueryOptions,
  getListProductsQueryKey,
  useCreateInventoryMovement,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO } from "date-fns";

const TYPE_COLORS: Record<string, string> = {
  stock_in: "text-green-700 border-green-300 bg-green-50",
  stock_out: "text-red-700 border-red-300 bg-red-50",
  adjustment: "text-blue-700 border-blue-300 bg-blue-50",
  sale: "text-purple-700 border-purple-300 bg-purple-50",
  return: "text-amber-700 border-amber-300 bg-amber-50",
};

export default function InventoryPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ productId: "", type: "stock_in", quantity: 1, notes: "" });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: movements, isLoading } = useQuery(getListInventoryMovementsQueryOptions());
  const { data: products } = useQuery(getListProductsQueryOptions());

  const createMovement = useCreateInventoryMovement();

  const handleSubmit = () => {
    if (!form.productId) return;
    createMovement.mutate({
      data: {
        productId: parseInt(form.productId),
        type: form.type as any,
        quantity: form.quantity,
        notes: form.notes || null,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Stock updated" });
        queryClient.invalidateQueries({ queryKey: getListInventoryMovementsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setDialogOpen(false);
        setForm({ productId: "", type: "stock_in", quantity: 1, notes: "" });
      },
      onError: () => toast({ title: "Error updating stock", variant: "destructive" })
    });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Inventory Movements</h1>
          <p className="text-sm text-muted-foreground">Track stock in, out, and adjustments</p>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="bg-teal-600 hover:bg-teal-700">
          Add Movement
        </Button>
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Date</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Product</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Type</th>
              <th className="text-right px-3 py-2.5 font-medium text-muted-foreground text-xs">Qty</th>
              <th className="text-right px-3 py-2.5 font-medium text-muted-foreground text-xs">Before</th>
              <th className="text-right px-3 py-2.5 font-medium text-muted-foreground text-xs">After</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">User</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Notes</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={8} className="text-center py-8 text-muted-foreground">Loading...</td></tr>}
            {!isLoading && (movements ?? []).length === 0 && (
              <tr><td colSpan={8} className="text-center py-8 text-muted-foreground">No movements recorded</td></tr>
            )}
            {(movements ?? []).map(m => (
              <tr key={m.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {(() => { try { return format(parseISO(m.createdAt as any), "MMM d, HH:mm"); } catch { return String(m.createdAt); } })()}
                </td>
                <td className="px-3 py-2 text-xs font-medium">{m.productName}</td>
                <td className="px-3 py-2">
                  <Badge variant="outline" className={`text-xs ${TYPE_COLORS[m.type] ?? ""}`}>
                    {m.type.replace("_", " ")}
                  </Badge>
                </td>
                <td className="px-3 py-2 text-right text-xs font-medium">{m.quantity}</td>
                <td className="px-3 py-2 text-right text-xs text-muted-foreground">{m.quantityBefore}</td>
                <td className="px-3 py-2 text-right text-xs font-medium">{m.quantityAfter}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">{m.userName ?? "-"}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground max-w-[160px] truncate">{m.notes ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Inventory Movement</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Product *</Label>
              <Select value={form.productId} onValueChange={v => setForm(f => ({ ...f, productId: v }))}>
                <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select product" /></SelectTrigger>
                <SelectContent>
                  {(products ?? []).map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name} (Stock: {p.currentStock})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Movement Type *</Label>
              <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="stock_in">Stock In</SelectItem>
                  <SelectItem value="stock_out">Stock Out</SelectItem>
                  <SelectItem value="adjustment">Adjustment</SelectItem>
                  <SelectItem value="return">Return</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Quantity *</Label>
              <Input type="number" min="1" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: parseInt(e.target.value) || 1 }))} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Notes</Label>
              <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="h-8 text-sm" placeholder="Optional notes..." />
            </div>
            <div className="flex gap-2 pt-1">
              <Button variant="outline" onClick={() => setDialogOpen(false)} size="sm">Cancel</Button>
              <Button onClick={handleSubmit} disabled={!form.productId || createMovement.isPending} size="sm" className="bg-teal-600 hover:bg-teal-700">
                Save Movement
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
