import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getListProductsQueryOptions,
  getListProductsQueryKey,
  getListSuppliersQueryOptions,
  getListBranchesQueryOptions,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = ["Analgesics", "Antibiotics", "Antidiabetics", "Antihypertensives", "Statins", "Antacids", "Antihistamines", "Bronchodilators", "Vitamins & Supplements", "Antiseptics", "Other"];

function ProductForm({ initial, onSave, onCancel, suppliers, branches }: any) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    genericName: initial?.genericName ?? "",
    barcode: initial?.barcode ?? "",
    category: initial?.category ?? CATEGORIES[0],
    unit: initial?.unit ?? "tablet",
    costPrice: initial?.costPrice ?? 0,
    sellingPrice: initial?.sellingPrice ?? 0,
    minStockLevel: initial?.minStockLevel ?? 10,
    currentStock: initial?.currentStock ?? 0,
    expiryDate: initial?.expiryDate ?? "",
    supplierId: initial?.supplierId ?? null,
    branchId: initial?.branchId ?? null,
    requiresPrescription: initial?.requiresPrescription ?? false,
    isActive: initial?.isActive ?? true,
  });

  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-3 py-2 max-h-[60vh] overflow-y-auto pr-2">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Name *</Label>
          <Input value={form.name} onChange={e => set("name", e.target.value)} className="h-8 text-sm" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Generic Name</Label>
          <Input value={form.genericName} onChange={e => set("genericName", e.target.value)} className="h-8 text-sm" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Barcode</Label>
          <Input value={form.barcode} onChange={e => set("barcode", e.target.value)} className="h-8 text-sm font-mono" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Category *</Label>
          <Select value={form.category} onValueChange={v => set("category", v)}>
            <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Unit</Label>
          <Select value={form.unit} onValueChange={v => set("unit", v)}>
            <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["tablet", "capsule", "ml", "mg", "pcs", "bottle", "box", "inhaler", "vial", "sachet"].map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Cost Price *</Label>
          <Input type="number" step="0.01" min="0" value={form.costPrice} onChange={e => set("costPrice", parseFloat(e.target.value) || 0)} className="h-8 text-sm" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Selling Price *</Label>
          <Input type="number" step="0.01" min="0" value={form.sellingPrice} onChange={e => set("sellingPrice", parseFloat(e.target.value) || 0)} className="h-8 text-sm" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Min Stock</Label>
          <Input type="number" min="0" value={form.minStockLevel} onChange={e => set("minStockLevel", parseInt(e.target.value) || 0)} className="h-8 text-sm" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Current Stock</Label>
          <Input type="number" min="0" value={form.currentStock} onChange={e => set("currentStock", parseInt(e.target.value) || 0)} className="h-8 text-sm" disabled={!!initial} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Expiry Date</Label>
          <Input type="date" value={form.expiryDate} onChange={e => set("expiryDate", e.target.value)} className="h-8 text-sm" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Supplier</Label>
          <Select value={form.supplierId ? String(form.supplierId) : "none"} onValueChange={v => set("supplierId", v === "none" ? null : parseInt(v))}>
            <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select supplier" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {(suppliers ?? []).map((s: any) => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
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
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch checked={form.requiresPrescription} onCheckedChange={v => set("requiresPrescription", v)} />
          <Label className="text-xs">Requires Prescription</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={form.isActive} onCheckedChange={v => set("isActive", v)} />
          <Label className="text-xs">Active</Label>
        </div>
      </div>
      <div className="flex gap-2 pt-2">
        <Button variant="outline" onClick={onCancel} size="sm">Cancel</Button>
        <Button onClick={() => onSave(form)} size="sm" className="bg-teal-600 hover:bg-teal-700">Save Product</Button>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: products, isLoading } = useQuery(
    getListProductsQueryOptions({ search: search || undefined, category: category !== "all" ? category : undefined })
  );
  const { data: suppliers } = useQuery(getListSuppliersQueryOptions());
  const { data: branches } = useQuery(getListBranchesQueryOptions());

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });

  const handleSave = (form: any) => {
    if (editingProduct) {
      updateMutation.mutate({ id: editingProduct.id, data: form }, {
        onSuccess: () => { toast({ title: "Product updated" }); invalidate(); setDialogOpen(false); },
        onError: () => toast({ title: "Error updating product", variant: "destructive" })
      });
    } else {
      createMutation.mutate({ data: form }, {
        onSuccess: () => { toast({ title: "Product created" }); invalidate(); setDialogOpen(false); },
        onError: () => toast({ title: "Error creating product", variant: "destructive" })
      });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this product?")) return;
    deleteMutation.mutate({ id }, {
      onSuccess: () => { toast({ title: "Product deleted" }); invalidate(); },
      onError: () => toast({ title: "Error deleting product", variant: "destructive" })
    });
  };

  const getStockStatus = (p: any) => {
    if (p.currentStock === 0) return { label: "Out of Stock", cls: "text-red-600 border-red-300 bg-red-50" };
    if (p.currentStock <= p.minStockLevel) return { label: "Low Stock", cls: "text-amber-600 border-amber-300 bg-amber-50" };
    return { label: "In Stock", cls: "text-green-600 border-green-300 bg-green-50" };
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Products</h1>
          <p className="text-sm text-muted-foreground">{products?.length ?? 0} products</p>
        </div>
        <Button onClick={() => { setEditingProduct(null); setDialogOpen(true); }} className="bg-teal-600 hover:bg-teal-700">
          Add Product
        </Button>
      </div>

      <div className="flex gap-2">
        <Input placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs h-8 text-sm" />
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-44 h-8 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Product</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Barcode</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Category</th>
              <th className="text-right px-3 py-2.5 font-medium text-muted-foreground text-xs">Cost</th>
              <th className="text-right px-3 py-2.5 font-medium text-muted-foreground text-xs">Price</th>
              <th className="text-center px-3 py-2.5 font-medium text-muted-foreground text-xs">Stock</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Expiry</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Status</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={9} className="text-center py-8 text-muted-foreground">Loading...</td></tr>}
            {!isLoading && (products ?? []).length === 0 && (
              <tr><td colSpan={9} className="text-center py-8 text-muted-foreground">No products found</td></tr>
            )}
            {(products ?? []).map(p => {
              const stock = getStockStatus(p);
              return (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-3 py-2.5">
                    <p className="font-medium text-sm">{p.name}</p>
                    {p.genericName && <p className="text-xs text-muted-foreground">{p.genericName}</p>}
                    {p.requiresPrescription && <Badge variant="outline" className="text-xs mt-0.5 text-purple-600 border-purple-300 bg-purple-50">Rx</Badge>}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{p.barcode ?? "-"}</td>
                  <td className="px-3 py-2.5 text-xs">{p.category}</td>
                  <td className="px-3 py-2.5 text-right text-xs">GH₵{p.costPrice.toFixed(2)}</td>
                  <td className="px-3 py-2.5 text-right text-xs font-medium text-teal-600">GH₵{p.sellingPrice.toFixed(2)}</td>
                  <td className="px-3 py-2.5 text-center text-xs">{p.currentStock} / {p.minStockLevel}</td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{p.expiryDate ?? "-"}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant="outline" className={`text-xs GH₵{stock.cls}`}>{stock.label}</Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { setEditingProduct(p); setDialogOpen(true); }}>Edit</Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive hover:text-destructive" onClick={() => handleDelete(p.id)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingProduct ? "Edit Product" : "Add Product"}</DialogTitle>
          </DialogHeader>
          <ProductForm
            initial={editingProduct}
            onSave={handleSave}
            onCancel={() => setDialogOpen(false)}
            suppliers={suppliers}
            branches={branches}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
