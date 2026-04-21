import { useState, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getListProductsQueryOptions,
  getListProductsQueryKey,
  getGetProductByBarcodeQueryOptions,
  useCreateSale,
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PrintableReceipt } from "@/components/receipt-templates";
import { Printer, WifiOff } from "lucide-react";
import { queueSale, cacheProducts, getCachedProducts } from "@/lib/offline-db";
import { useOnline } from "@/lib/use-online";

interface CartItem {
  productId: number;
  name: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  discountPercent: number;
}

export default function POSPage() {
  const { user, selectedBranchId } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [barcodeQuery, setBarcodeQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderDiscount, setOrderDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card" | "mobile">("cash");
  const [customerName, setCustomerName] = useState("");
  const [receiptDialog, setReceiptDialog] = useState(false);
  const [completedSale, setCompletedSale] = useState<any>(null);
  const [completedCartItems, setCompletedCartItems] = useState<CartItem[]>([]);
  const [receiptFormat, setReceiptFormat] = useState<"thermal" | "a4">("thermal");

  const online = useOnline();
  const [offlineProducts, setOfflineProducts] = useState<any[] | null>(null);

  const { data: onlineProducts } = useQuery({
    ...getListProductsQueryOptions({ search: search || undefined }),
    enabled: online && search.length > 0,
  });

  const { data: allProducts } = useQuery({
    ...getListProductsQueryOptions({}),
    enabled: online,
  });

  useEffect(() => {
    if (allProducts && Array.isArray(allProducts) && allProducts.length > 0) {
      cacheProducts(allProducts).catch(() => {});
    }
  }, [allProducts]);

  useEffect(() => {
    if (!online) {
      getCachedProducts().then(setOfflineProducts).catch(() => setOfflineProducts([]));
    } else {
      setOfflineProducts(null);
    }
  }, [online]);

  const products = online
    ? onlineProducts
    : (offlineProducts ?? []).filter((p: any) => {
        if (!search) return false;
        const q = search.toLowerCase();
        return p.name?.toLowerCase().includes(q) || p.barcode?.toLowerCase().includes(q);
      });

  const { data: barcodeProductOnline } = useQuery({
    ...getGetProductByBarcodeQueryOptions(barcodeQuery),
    enabled: online && !!barcodeQuery,
  });

  const barcodeProduct = online
    ? barcodeProductOnline
    : (offlineProducts ?? []).find((p: any) => p.barcode === barcodeQuery);

  const createSaleMutation = useCreateSale();

  const addToCart = (product: any) => {
    setCart(prev => {
      const existing = prev.find(i => i.productId === product.id);
      if (existing) {
        return prev.map(i => i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, {
        productId: product.id,
        name: product.name,
        unit: product.unit,
        unitPrice: product.sellingPrice,
        quantity: 1,
        discountPercent: 0,
      }];
    });
    setSearch("");
  };

  if (barcodeProduct && barcodeQuery) {
    addToCart(barcodeProduct);
    setBarcodeInput("");
    setBarcodeQuery("");
  }

  const handleBarcodeKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && barcodeInput.trim()) {
      setBarcodeQuery(barcodeInput.trim());
    }
  };

  const updateQty = (productId: number, qty: number) => {
    if (qty <= 0) setCart(c => c.filter(i => i.productId !== productId));
    else setCart(c => c.map(i => i.productId === productId ? { ...i, quantity: qty } : i));
  };

  const updateDiscount = (productId: number, discount: number) => {
    setCart(c => c.map(i => i.productId === productId ? { ...i, discountPercent: Math.max(0, Math.min(100, discount)) } : i));
  };

  const subtotal = cart.reduce((acc, i) => acc + i.unitPrice * i.quantity * (1 - i.discountPercent / 100), 0);
  const discountAmount = subtotal * (orderDiscount / 100);
  const total = subtotal - discountAmount;

  const finishSaleSuccess = (sale: any, currentCart: CartItem[]) => {
    setCompletedSale({ ...sale, discountPercent: orderDiscount, paymentMethod, customerName });
    setCompletedCartItems([...currentCart]);
    setReceiptDialog(true);
    setCart([]);
    setOrderDiscount(0);
    setCustomerName("");
    queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
  };

  const handleCheckout = async () => {
    if (cart.length === 0) { toast({ title: "Cart is empty", variant: "destructive" }); return; }
    if (!user) return;

    const payload = {
      cashierId: user.id,
      branchId: selectedBranchId,
      customerName: customerName || null,
      paymentMethod,
      discountPercent: orderDiscount,
      items: cart.map(i => ({
        productId: i.productId,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        discountPercent: i.discountPercent,
      })),
    };

    const queueOffline = async (reason: string) => {
      const queued = await queueSale(payload);
      const offlineSale = {
        receiptNumber: `OFF-${queued.localId.slice(-6).toUpperCase()}`,
        createdAt: new Date().toISOString(),
        discountPercent: orderDiscount,
        paymentMethod,
        customerName,
        offline: true,
      };
      finishSaleSuccess(offlineSale, cart);
      toast({
        title: "Sale queued offline",
        description: `${reason}. Will sync automatically when online.`,
      });
    };

    if (!online) {
      await queueOffline("You are offline");
      return;
    }

    createSaleMutation.mutate({ data: payload }, {
      onSuccess: (sale) => {
        finishSaleSuccess(sale, cart);
        toast({ title: "Sale completed!", description: `Receipt #${sale.receiptNumber}` });
      },
      onError: async (err: any) => {
        await queueOffline("Server unreachable");
      }
    });
  };

  return (
    <div className="h-full flex" style={{ height: "calc(100vh - 0px)" }}>
      <div className="flex-1 p-4 flex flex-col gap-3 overflow-y-auto">
        <div className="flex gap-2">
          <div className="flex-1">
            <Input
              placeholder="Search products by name..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="h-9"
            />
          </div>
          <Input
            placeholder="Scan barcode + Enter"
            value={barcodeInput}
            onChange={e => setBarcodeInput(e.target.value)}
            onKeyDown={handleBarcodeKey}
            className="h-9 w-44 font-mono"
          />
        </div>

        {search && (
          <div className="grid grid-cols-2 xl:grid-cols-3 gap-2">
            {(products ?? []).slice(0, 12).map(p => (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                disabled={p.currentStock <= 0}
                className="text-left p-3 rounded-lg border border-border hover:border-teal-400 hover:bg-teal-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <p className="text-sm font-medium truncate">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.category} · {p.unit}</p>
                <div className="flex justify-between items-center mt-1">
                  <span className="text-sm font-bold text-teal-600">GH₵{p.sellingPrice.toFixed(2)}</span>
                  <Badge variant="outline" className={`text-xs GH₵{p.currentStock <= p.minStockLevel ? "text-amber-600 border-amber-300" : "text-green-600 border-green-300"}`}>
                    {p.currentStock} {p.unit}
                  </Badge>
                </div>
              </button>
            ))}
            {(products ?? []).length === 0 && (
              <div className="col-span-full text-center py-6 text-muted-foreground text-sm">No products found</div>
            )}
          </div>
        )}

        {!search && (
          <div className="flex-1 flex items-center justify-center text-center">
            <div>
              <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <p className="text-muted-foreground text-sm">Search for a product or scan a barcode to add items</p>
            </div>
          </div>
        )}
      </div>

      <div className="w-72 border-l border-border bg-card flex flex-col">
        <div className="p-3 border-b border-border">
          <h2 className="font-semibold text-sm">Current Order</h2>
          <Input
            placeholder="Customer name (optional)"
            value={customerName}
            onChange={e => setCustomerName(e.target.value)}
            className="mt-2 h-8 text-sm"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {cart.length === 0 && (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">Cart is empty</div>
          )}
          {cart.map(item => (
            <div key={item.productId} className="p-2 bg-muted/40 rounded-md">
              <div className="flex items-start justify-between gap-1">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground">GH₵{item.unitPrice.toFixed(2)} / {item.unit}</p>
                </div>
                <button onClick={() => updateQty(item.productId, 0)} className="text-muted-foreground hover:text-destructive text-xs shrink-0">×</button>
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="flex items-center gap-1">
                  <button onClick={() => updateQty(item.productId, item.quantity - 1)} className="w-5 h-5 rounded border border-border flex items-center justify-center text-xs hover:bg-muted">-</button>
                  <span className="text-xs w-6 text-center font-medium">{item.quantity}</span>
                  <button onClick={() => updateQty(item.productId, item.quantity + 1)} className="w-5 h-5 rounded border border-border flex items-center justify-center text-xs hover:bg-muted">+</button>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-muted-foreground">D%</span>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={item.discountPercent}
                    onChange={e => updateDiscount(item.productId, parseFloat(e.target.value) || 0)}
                    className="w-12 h-5 text-xs p-1"
                  />
                </div>
                <span className="text-xs font-medium ml-auto">GH₵{(item.unitPrice * item.quantity * (1 - item.discountPercent / 100)).toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-border space-y-3">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>GH₵{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Order Disc %</span>
              <Input
                type="number"
                min="0"
                max="100"
                value={orderDiscount}
                onChange={e => setOrderDiscount(parseFloat(e.target.value) || 0)}
                className="w-16 h-6 text-xs p-1"
              />
            </div>
            {orderDiscount > 0 && <div className="flex justify-between text-red-600 text-xs"><span>Discount</span><span>-GH₵{discountAmount.toFixed(2)}</span></div>}
            <div className="flex justify-between font-bold text-base border-t border-border pt-1.5">
              <span>Total</span>
              <span className="text-teal-600">GH₵{total.toFixed(2)}</span>
            </div>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Payment</Label>
            <Select value={paymentMethod} onValueChange={v => setPaymentMethod(v as any)}>
              <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="card">Card</SelectItem>
                <SelectItem value="mobile">Mobile</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={handleCheckout}
            disabled={cart.length === 0 || createSaleMutation.isPending}
            className="w-full bg-teal-600 hover:bg-teal-700"
          >
            {createSaleMutation.isPending ? "Processing..." : `Checkout — GH₵${total.toFixed(2)}`}
          </Button>
        </div>
      </div>

      <Dialog open={receiptDialog} onOpenChange={setReceiptDialog}>
        <DialogContent className="max-w-2xl no-print">
          <DialogHeader>
            <DialogTitle>Sale Complete</DialogTitle>
            <DialogDescription>Choose a format and print or download the receipt.</DialogDescription>
          </DialogHeader>
          {completedSale && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Label className="text-sm">Format:</Label>
                <Select value={receiptFormat} onValueChange={v => setReceiptFormat(v as "thermal" | "a4")}>
                  <SelectTrigger className="w-40 h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="thermal">Thermal (80mm)</SelectItem>
                    <SelectItem value="a4">A4 Invoice</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="border rounded-md overflow-auto bg-gray-100 p-4 max-h-[60vh]">
                <div style={{ transform: receiptFormat === "a4" ? "scale(0.55)" : "scale(1)", transformOrigin: "top center" }}>
                  <PrintableReceipt
                    sale={{
                      receiptNumber: completedSale.receiptNumber,
                      createdAt: completedSale.createdAt,
                      paymentMethod: completedSale.paymentMethod,
                      customerName: completedSale.customerName,
                      discountPercent: completedSale.discountPercent,
                      cashierName: user?.fullName,
                    }}
                    items={completedCartItems}
                    format={receiptFormat}
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button onClick={() => window.print()} variant="outline" className="flex-1">
                  <Printer className="w-4 h-4 mr-2" />Print Receipt
                </Button>
                <Button onClick={() => setReceiptDialog(false)} className="flex-1 bg-teal-600 hover:bg-teal-700">Done</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {completedSale && receiptDialog && (
        <div className={`print-only print-GH₵{receiptFormat}`}>
          <PrintableReceipt
            sale={{
              receiptNumber: completedSale.receiptNumber,
              createdAt: completedSale.createdAt,
              paymentMethod: completedSale.paymentMethod,
              customerName: completedSale.customerName,
              discountPercent: completedSale.discountPercent,
              cashierName: user?.fullName,
            }}
            items={completedCartItems}
            format={receiptFormat}
          />
        </div>
      )}
    </div>
  );
}
