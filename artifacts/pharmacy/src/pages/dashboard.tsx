import { useQuery } from "@tanstack/react-query";
import {
  getGetDashboardSummaryQueryOptions,
  getGetSalesChartQueryOptions,
  getGetTopProductsQueryOptions,
  getGetCategoryBreakdownQueryOptions,
  getGetExpiryAlertsQueryOptions,
  getGetLowStockAlertsQueryOptions,
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { format, parseISO } from "date-fns";

const COLORS = ["#14b8a6", "#0ea5e9", "#22c55e", "#f59e0b", "#ef4444"];

function KpiCard({ title, value, subtitle, icon, color }: { title: string; value: string; subtitle?: string; icon: React.ReactNode; color: string }) {
  return (
    <Card className="border border-border shadow-sm">
      <CardContent className="pt-5 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
            <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center GH₵{color}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { selectedBranchId } = useAuth();
  const branchParam = selectedBranchId ? { branchId: selectedBranchId } : undefined;

  const { data: summary } = useQuery(getGetDashboardSummaryQueryOptions(branchParam));
  const { data: salesChart } = useQuery(getGetSalesChartQueryOptions(branchParam));
  const { data: topProducts } = useQuery(getGetTopProductsQueryOptions({ limit: 5, ...branchParam }));
  const { data: categoryBreakdown } = useQuery(getGetCategoryBreakdownQueryOptions(branchParam));
  const { data: expiryAlerts } = useQuery(getGetExpiryAlertsQueryOptions(branchParam));
  const { data: lowStockAlerts } = useQuery(getGetLowStockAlertsQueryOptions(branchParam));

  const chartData = (salesChart ?? []).map(d => ({
    ...d,
    date: (() => { try { return format(parseISO(d.date), "MMM d"); } catch { return d.date; } })(),
  }));

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Today's overview and key metrics</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard
          title="Today's Sales"
          value={`GH₵${(summary?.todaySales ?? 0).toFixed(2)}`}
          subtitle={`GH₵{summary?.todayTransactions ?? 0} transactions`}
          color="bg-teal-50 text-teal-600"
          icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
        <KpiCard
          title="Today's Profit"
          value={`GH₵${(summary?.todayProfit ?? 0).toFixed(2)}`}
          color="bg-green-50 text-green-600"
          icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
        />
        <KpiCard
          title="Month Sales"
          value={`GH₵${(summary?.monthSales ?? 0).toFixed(2)}`}
          subtitle={`GH₵{summary?.monthTransactions ?? 0} transactions`}
          color="bg-blue-50 text-blue-600"
          icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>}
        />
        <KpiCard
          title="Total Products"
          value={String(summary?.totalProducts ?? 0)}
          color="bg-purple-50 text-purple-600"
          icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>}
        />
        <KpiCard
          title="Low Stock"
          value={String(summary?.lowStockCount ?? 0)}
          color="bg-amber-50 text-amber-600"
          icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
        />
        <KpiCard
          title="Expiry Alerts"
          value={String(summary?.expiryAlertCount ?? 0)}
          color="bg-red-50 text-red-600"
          icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Sales Trend (30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} interval={4} />
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `GH₵${v}`} />
                <Tooltip formatter={(value: any) => [`GH₵${Number(value).toFixed(2)}`]} />
                <Area type="monotone" dataKey="sales" stroke="#14b8a6" strokeWidth={2} fill="url(#salesGrad)" name="Sales" />
                <Area type="monotone" dataKey="profit" stroke="#22c55e" strokeWidth={2} fill="url(#profitGrad)" name="Profit" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Category Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={categoryBreakdown ?? []} dataKey="totalSales" nameKey="category" cx="50%" cy="50%" outerRadius={65}>
                  {(categoryBreakdown ?? []).map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => [`GH₵${Number(value).toFixed(2)}`]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1 mt-1">
              {(categoryBreakdown ?? []).slice(0, 5).map((cat, i) => (
                <div key={cat.category} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-muted-foreground truncate max-w-[100px]">{cat.category}</span>
                  </div>
                  <span className="font-medium">{cat.percentage}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Top Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(topProducts ?? []).length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No sales data yet</p>}
              {(topProducts ?? []).map((p, i) => (
                <div key={p.productId} className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-bold text-muted-foreground w-4">#{i + 1}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.totalQuantity} units</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-teal-600 shrink-0">GH₵{p.totalRevenue.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(lowStockAlerts ?? []).length === 0 && <p className="text-sm text-muted-foreground text-center py-4">All products well stocked</p>}
              {(lowStockAlerts ?? []).slice(0, 5).map(p => (
                <div key={p.productId} className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.category}</p>
                  </div>
                  <Badge variant="outline" className="text-xs border-amber-300 text-amber-700 bg-amber-50">
                    {p.currentStock}/{p.minStockLevel}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              Expiry Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(expiryAlerts ?? []).length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No expiry alerts</p>}
              {(expiryAlerts ?? []).slice(0, 5).map(p => (
                <div key={p.productId} className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.expiryDate}</p>
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-xs GH₵{(p as any).status === "expired" ? "border-red-300 text-red-700 bg-red-50" : (p as any).status === "critical" ? "border-orange-300 text-orange-700 bg-orange-50" : "border-yellow-300 text-yellow-700 bg-yellow-50"}`}
                  >
                    {(p as any).status === "expired" ? "Expired" : `GH₵{p.daysUntilExpiry}d`}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
