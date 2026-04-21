import { format } from "date-fns";

export interface ReceiptItem {
  name: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
}

export interface ReceiptData {
  receiptNumber: string;
  createdAt?: string | Date;
  paymentMethod?: string;
  customerName?: string | null;
  discountPercent: number;
  cashierName?: string;
  branchName?: string;
}

function calcTotals(items: ReceiptItem[], orderDiscountPercent: number) {
  const subtotal = items.reduce(
    (acc, i) => acc + i.unitPrice * i.quantity * (1 - i.discountPercent / 100),
    0,
  );
  const discountAmount = subtotal * (orderDiscountPercent / 100);
  const total = subtotal - discountAmount;
  return { subtotal, discountAmount, total };
}

export function ThermalReceipt({ sale, items }: { sale: ReceiptData; items: ReceiptItem[] }) {
  const { subtotal, discountAmount, total } = calcTotals(items, sale.discountPercent);
  const date = sale.createdAt ? new Date(sale.createdAt) : new Date();

  return (
    <div className="thermal-receipt font-mono text-[11px] leading-tight bg-white text-black mx-auto p-3" style={{ width: "80mm" }}>
      <div className="text-center">
        <p className="font-bold text-sm">PharmaCare</p>
        <p className="text-[10px]">Pharmacy Management System</p>
        {sale.branchName && <p className="text-[10px]">{sale.branchName}</p>}
      </div>
      <div className="border-t border-dashed border-black my-2" />
      <div className="text-[10px]">
        <div className="flex justify-between"><span>Receipt:</span><span>{sale.receiptNumber}</span></div>
        <div className="flex justify-between"><span>Date:</span><span>{format(date, "yyyy-MM-dd HH:mm")}</span></div>
        {sale.cashierName && <div className="flex justify-between"><span>Cashier:</span><span>{sale.cashierName}</span></div>}
        {sale.customerName && <div className="flex justify-between"><span>Customer:</span><span>{sale.customerName}</span></div>}
      </div>
      <div className="border-t border-dashed border-black my-2" />
      <div className="space-y-1">
        {items.map((item, i) => {
          const lineTotal = item.unitPrice * item.quantity * (1 - item.discountPercent / 100);
          return (
            <div key={i}>
              <div className="font-medium truncate">{item.name}</div>
              <div className="flex justify-between text-[10px]">
                <span>
                  {item.quantity} x GH₵{item.unitPrice.toFixed(2)}
                  {item.discountPercent > 0 ? ` (-GH₵{item.discountPercent}%)` : ""}
                </span>
                <span>GH₵{lineTotal.toFixed(2)}</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="border-t border-dashed border-black my-2" />
      <div className="space-y-0.5">
        <div className="flex justify-between"><span>Subtotal</span><span>GH₵{subtotal.toFixed(2)}</span></div>
        {sale.discountPercent > 0 && (
          <div className="flex justify-between"><span>Discount ({sale.discountPercent}%)</span><span>-GH₵{discountAmount.toFixed(2)}</span></div>
        )}
        <div className="flex justify-between font-bold text-sm border-t border-black pt-1 mt-1">
          <span>TOTAL</span><span>GH₵{total.toFixed(2)}</span>
        </div>
      </div>
      <div className="border-t border-dashed border-black my-2" />
      <div className="text-[10px]">
        <div className="flex justify-between"><span>Payment:</span><span>{sale.paymentMethod?.toUpperCase()}</span></div>
        <div className="flex justify-between"><span>Items:</span><span>{items.reduce((a, i) => a + i.quantity, 0)}</span></div>
      </div>
      <div className="text-center mt-3 text-[10px]">
        <p>Thank you for your purchase!</p>
        <p className="mt-1">Please keep this receipt</p>
      </div>
    </div>
  );
}

export function A4Receipt({ sale, items }: { sale: ReceiptData; items: ReceiptItem[] }) {
  const { subtotal, discountAmount, total } = calcTotals(items, sale.discountPercent);
  const date = sale.createdAt ? new Date(sale.createdAt) : new Date();

  return (
    <div className="a4-receipt bg-white text-black mx-auto" style={{ width: "210mm", minHeight: "297mm", padding: "20mm" }}>
      <div className="flex items-start justify-between border-b-2 border-teal-600 pb-6 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-teal-700">PharmaCare</h1>
          <p className="text-sm text-gray-600 mt-1">Pharmacy Management System</p>
          {sale.branchName && <p className="text-sm text-gray-700 mt-1">{sale.branchName}</p>}
        </div>
        <div className="text-right">
          <h2 className="text-2xl font-semibold text-gray-800">INVOICE</h2>
          <p className="text-sm text-gray-600 mt-1">#{sale.receiptNumber}</p>
          <p className="text-sm text-gray-600">{format(date, "MMMM d, yyyy 'at' HH:mm")}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-8 mb-6">
        <div>
          <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">Billed To</p>
          <p className="font-medium">{sale.customerName || "Walk-in Customer"}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">Payment Method</p>
          <p className="font-medium capitalize">{sale.paymentMethod}</p>
          {sale.cashierName && (
            <>
              <p className="text-xs uppercase tracking-wider text-gray-500 mb-1 mt-2">Served By</p>
              <p className="font-medium">{sale.cashierName}</p>
            </>
          )}
        </div>
      </div>

      <table className="w-full mb-6 text-sm">
        <thead>
          <tr className="bg-gray-100 text-left">
            <th className="px-3 py-2 font-semibold">#</th>
            <th className="px-3 py-2 font-semibold">Item</th>
            <th className="px-3 py-2 font-semibold text-right">Qty</th>
            <th className="px-3 py-2 font-semibold text-right">Unit Price</th>
            <th className="px-3 py-2 font-semibold text-right">Discount</th>
            <th className="px-3 py-2 font-semibold text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => {
            const lineTotal = item.unitPrice * item.quantity * (1 - item.discountPercent / 100);
            return (
              <tr key={i} className="border-b border-gray-200">
                <td className="px-3 py-2">{i + 1}</td>
                <td className="px-3 py-2">{item.name}</td>
                <td className="px-3 py-2 text-right">{item.quantity}</td>
                <td className="px-3 py-2 text-right">GH₵{item.unitPrice.toFixed(2)}</td>
                <td className="px-3 py-2 text-right">{item.discountPercent > 0 ? `GH₵{item.discountPercent}%` : "—"}</td>
                <td className="px-3 py-2 text-right font-medium">GH₵{lineTotal.toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="flex justify-end">
        <div className="w-72 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Subtotal</span>
            <span>GH₵{subtotal.toFixed(2)}</span>
          </div>
          {sale.discountPercent > 0 && (
            <div className="flex justify-between text-red-600">
              <span>Order Discount ({sale.discountPercent}%)</span>
              <span>-GH₵{discountAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-bold border-t-2 border-gray-800 pt-2">
            <span>TOTAL</span>
            <span className="text-teal-700">GH₵{total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="mt-16 pt-6 border-t border-gray-200 text-center text-xs text-gray-500">
        <p>Thank you for choosing PharmaCare</p>
        <p className="mt-1">For inquiries, please retain this invoice and contact your branch.</p>
      </div>
    </div>
  );
}

export function PrintableReceipt({
  sale,
  items,
  format: fmt,
}: {
  sale: ReceiptData;
  items: ReceiptItem[];
  format: "thermal" | "a4";
}) {
  return fmt === "a4" ? <A4Receipt sale={sale} items={items} /> : <ThermalReceipt sale={sale} items={items} />;
}
