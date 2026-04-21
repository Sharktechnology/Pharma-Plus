import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getListSalesQueryOptions,
  getListSalesQueryKey,
  getGetSaleQueryOptions,
  useVoidSale,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO } from "date-fns";
import { PrintableReceipt } from "@/components/receipt-templates";
import { Printer } from "lucide-react";

function SaleDetailView({ saleId, onClose }: { saleId: number; onClose: () => void }) {
  const { data: sale } = useQuery({ ...getGetSaleQueryOptions(saleId), enabled: !!saleId });
  const voidMutation = useVoidSale();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [receiptFormat, setReceiptFormat] = useState<"thermal" | "a4">("thermal");

  const handleVoid = () => {
    if (!confirm("Void this sale? This will restore inventory.")) return;
    voidMutation.mutate({ id: saleId }, {
      onSuccess: () => {
        toast({ title: "Sale voided" });
        queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
        onClose();
      },
      onError: () => toast({ title: "Error voiding sale", variant: "destructive" })
    });
  };

  if (!sale) return <div className="p-4 text-center text-muted-foreground">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">Receipt #</p>
          <p className="font-mono font-medium">{sale.receiptNumber}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Date</p>
          <p className="font-medium">{(() => { try { return format(parseISO(sale.createdAt as any), "MMM d, yyyy HH:mm"); } catch { return String(sale.createdAt); } })()}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Cashier</p>
          <p>{sale.cashierName}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Payment</p>
          <Badge variant="outline" className="text-xs capitalize">{sale.paymentMethod}</Badge>
        </div>
        {sale.customerName && <div className="col-span-2"><p className="text-xs text-muted-foreground">Customer</p><p>{sale.customerName}</p></div>}
      </div>

      <div className="border rounded-md overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left px-3 py-2 font-medium">Product</th>
              <th className="text-center px-3 py-2 font-medium">Qty</th>
              <th className="text-right px-3 py-2 font-medium">Price</th>
              <th className="text-right px-3 py-2 font-medium">Disc%</th>
              <th className="text-right px-3 py-2 font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {((sale as any).items ?? []).map((item: any) => (
              <tr key={item.id} className="border-t border-border">
                <td className="px-3 py-1.5">{item.productName}</td>
                <td className="px-3 py-1.5 text-center">{item.quantity}</td>
                <td className="px-3 py-1.5 text-right">GH₵{item.unitPrice.toFixed(2)}</td>
                <td className="px-3 py-1.5 text-right">{item.discountPercent}%</td>
                <td className="px-3 py-1.5 text-right font-medium">GH₵{item.lineTotal.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-1 text-sm">
        <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>GH₵{sale.subtotal.toFixed(2)}</span></div>
        {sale.discountPercent > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Discount ({sale.discountPercent}%)</span><span>-GH₵{sale.discountAmount.toFixed(2)}</span></div>}
        <div className="flex justify-between font-bold text-base border-t border-border pt-1"><span>Total</span><span className="text-teal-600">GH₵{sale.total.toFixed(2)}</span></div>
      </div>

      <div className="flex gap-2 items-center no-print">
        <Select value={receiptFormat} onValueChange={v => setReceiptFormat(v as "thermal" | "a4")}>
          <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="thermal">Thermal (80mm)</SelectItem>
            <SelectItem value="a4">A4 Invoice</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="w-3.5 h-3.5 mr-1.5" />Print
        </Button>
        {sale.status === "completed" && (
          <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={handleVoid} disabled={voidMutation.isPending}>
            Void Sale
          </Button>
        )}
        <Button size="sm" onClick={onClose} className="ml-auto bg-teal-600 hover:bg-teal-700">Close</Button>
      </div>

      <div className={`print-only print-GH₵{receiptFormat}`}>
        <PrintableReceipt
          sale={{
            receiptNumber: sale.receiptNumber,
            createdAt: sale.createdAt as any,
            paymentMethod: sale.paymentMethod,
            customerName: sale.customerName,
            discountPercent: sale.discountPercent,
            cashierName: sale.cashierName,
          }}
          items={((sale as any).items ?? []).map((it: any) => ({
            name: it.productName,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            discountPercent: it.discountPercent,
          }))}
          format={receiptFormat}
        />
      </div>
    </div>
  );
}

export default function SalesPage() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedSaleId, setSelectedSaleId] = useState<number | null>(null);

  const { data: sales, isLoading } = useQuery(
    getListSalesQueryOptions({ dateFrom: dateFrom || undefined, dateTo: dateTo || undefined })
  );

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-xl font-bold">Sales History</h1>
        <p className="text-sm text-muted-foreground">{sales?.length ?? 0} transactions</p>
      </div>

      <div className="flex gap-2 items-center">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">From</span>
          <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="h-8 text-sm w-36" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">To</span>
          <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="h-8 text-sm w-36" />
        </div>
        {(dateFrom || dateTo) && <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => { setDateFrom(""); setDateTo(""); }}>Clear</Button>}
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Receipt</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Date</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Cashier</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Customer</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Payment</th>
              <th className="text-right px-3 py-2.5 font-medium text-muted-foreground text-xs">Total</th>
              <th className="text-left px-3 py-2.5 font-medium text-muted-foreground text-xs">Status</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={8} className="text-center py-8 text-muted-foreground">Loading...</td></tr>}
            {!isLoading && (sales ?? []).length === 0 && <tr><td colSpan={8} className="text-center py-8 text-muted-foreground">No sales found</td></tr>}
            {(sales ?? []).map(s => (
              <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/30 cursor-pointer" onClick={() => setSelectedSaleId(s.id)}>
                <td className="px-3 py-2 font-mono text-xs">{s.receiptNumber}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">{(() => { try { return format(parseISO(s.createdAt as any), "MMM d, HH:mm"); } catch { return String(s.createdAt); } })()}</td>
                <td className="px-3 py-2 text-xs">{s.cashierName}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">{s.customerName ?? "-"}</td>
                <td className="px-3 py-2"><Badge variant="outline" className="text-xs capitalize">{s.paymentMethod}</Badge></td>
                <td className="px-3 py-2 text-right text-sm font-medium text-teal-600">GH₵{s.total.toFixed(2)}</td>
                <td className="px-3 py-2">
                  <Badge variant="outline" className={`text-xs GH₵{s.status === "completed" ? "text-green-700 border-green-300 bg-green-50" : "text-red-700 border-red-300 bg-red-50"}`}>
                    {s.status}
                  </Badge>
                </td>
                <td className="px-3 py-2"><Button size="sm" variant="ghost" className="h-7 px-2 text-xs">View</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={!!selectedSaleId} onOpenChange={open => !open && setSelectedSaleId(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Sale Detail</DialogTitle>
          </DialogHeader>
          {selectedSaleId && <SaleDetailView saleId={selectedSaleId} onClose={() => setSelectedSaleId(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
