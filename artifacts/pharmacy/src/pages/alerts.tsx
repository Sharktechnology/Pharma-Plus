import { useQuery } from "@tanstack/react-query";
import {
  getGetExpiryAlertsQueryOptions,
  getGetLowStockAlertsQueryOptions,
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AlertsPage() {
  const { selectedBranchId } = useAuth();
  const branchParam = selectedBranchId ? { branchId: selectedBranchId } : undefined;

  const { data: expiryAlerts } = useQuery(getGetExpiryAlertsQueryOptions(branchParam));
  const { data: lowStockAlerts } = useQuery(getGetLowStockAlertsQueryOptions(branchParam));

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Alerts</h1>
        <p className="text-sm text-muted-foreground">Expiry and low stock warnings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
              Expiry Alerts
              <Badge className="ml-auto bg-red-100 text-red-700 text-xs border-red-200">{(expiryAlerts ?? []).length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(expiryAlerts ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">No expiry alerts</p>
            )}
            <div className="space-y-2">
              {(expiryAlerts ?? []).map(p => (
                <div key={p.productId} className="flex items-center justify-between p-2.5 rounded-md border border-border hover:bg-muted/30">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.category} · Expires: {p.expiryDate}</p>
                    <p className="text-xs text-muted-foreground">Stock: {p.currentStock} units</p>
                  </div>
                  <div className="ml-3 text-right">
                    <Badge
                      variant="outline"
                      className={`text-xs ${(p as any).status === "expired" ? "border-red-300 text-red-700 bg-red-50" : (p as any).status === "critical" ? "border-orange-300 text-orange-700 bg-orange-50" : "border-yellow-300 text-yellow-700 bg-yellow-50"}`}
                    >
                      {(p as any).status === "expired" ? "EXPIRED" : (p as any).status === "critical" ? `${p.daysUntilExpiry}d critical` : `${p.daysUntilExpiry}d warning`}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Low Stock Alerts
              <Badge className="ml-auto bg-amber-100 text-amber-700 text-xs border-amber-200">{(lowStockAlerts ?? []).length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(lowStockAlerts ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">All products well stocked</p>
            )}
            <div className="space-y-2">
              {(lowStockAlerts ?? []).map(p => (
                <div key={p.productId} className="flex items-center justify-between p-2.5 rounded-md border border-border hover:bg-muted/30">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.category}</p>
                    {p.supplierName && <p className="text-xs text-muted-foreground">Supplier: {p.supplierName}</p>}
                  </div>
                  <div className="ml-3 text-right">
                    <p className="text-xs font-medium">
                      <span className="text-red-600">{p.currentStock}</span>
                      <span className="text-muted-foreground"> / {p.minStockLevel}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">units</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
