import { Router, type IRouter } from "express";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { db, salesTable, saleItemsTable, productsTable, branchesTable } from "@workspace/db";
import {
  GetDashboardSummaryQueryParams,
  GetSalesChartQueryParams,
  GetTopProductsQueryParams,
  GetCategoryBreakdownQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const parsed = GetDashboardSummaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const branchCondition = parsed.data.branchId
    ? eq(salesTable.branchId, parsed.data.branchId)
    : sql`1=1`;

  const productBranchCondition = parsed.data.branchId
    ? eq(productsTable.branchId, parsed.data.branchId)
    : sql`1=1`;

  const [todayStats] = await db
    .select({
      total: sql<string>`COALESCE(SUM(${salesTable.total}), 0)`,
      count: sql<string>`CAST(COUNT(*) AS TEXT)`,
    })
    .from(salesTable)
    .where(and(branchCondition, gte(salesTable.createdAt, todayStart), sql`${salesTable.status} = 'completed'`));

  const [monthStats] = await db
    .select({
      total: sql<string>`COALESCE(SUM(${salesTable.total}), 0)`,
      count: sql<string>`CAST(COUNT(*) AS TEXT)`,
    })
    .from(salesTable)
    .where(and(branchCondition, gte(salesTable.createdAt, monthStart), sql`${salesTable.status} = 'completed'`));

  const [totalProductsRow] = await db
    .select({ count: sql<string>`CAST(COUNT(*) AS TEXT)` })
    .from(productsTable)
    .where(productBranchCondition);

  const [lowStockRow] = await db
    .select({ count: sql<string>`CAST(COUNT(*) AS TEXT)` })
    .from(productsTable)
    .where(and(productBranchCondition, sql`${productsTable.currentStock} <= ${productsTable.minStockLevel}`));

  const ninetyDays = new Date();
  ninetyDays.setDate(ninetyDays.getDate() + 90);
  const ninetyDaysStr = ninetyDays.toISOString().split("T")[0];
  const [expiryAlertRow] = await db
    .select({ count: sql<string>`CAST(COUNT(*) AS TEXT)` })
    .from(productsTable)
    .where(and(productBranchCondition, sql`${productsTable.expiryDate} IS NOT NULL`, lte(productsTable.expiryDate, ninetyDaysStr)));

  const todaySalesItems = await db
    .select({
      costPrice: productsTable.costPrice,
      quantity: saleItemsTable.quantity,
      lineTotal: saleItemsTable.lineTotal,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(saleItemsTable.saleId, salesTable.id))
    .innerJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(and(branchCondition, gte(salesTable.createdAt, todayStart), sql`${salesTable.status} = 'completed'`));

  const todayProfit = todaySalesItems.reduce((acc, item) => {
    return acc + parseFloat(item.lineTotal) - parseFloat(item.costPrice) * item.quantity;
  }, 0);

  const monthSalesItems = await db
    .select({
      costPrice: productsTable.costPrice,
      quantity: saleItemsTable.quantity,
      lineTotal: saleItemsTable.lineTotal,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(saleItemsTable.saleId, salesTable.id))
    .innerJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(and(branchCondition, gte(salesTable.createdAt, monthStart), sql`${salesTable.status} = 'completed'`));

  const monthProfit = monthSalesItems.reduce((acc, item) => {
    return acc + parseFloat(item.lineTotal) - parseFloat(item.costPrice) * item.quantity;
  }, 0);

  res.json({
    todaySales: parseFloat(todayStats?.total ?? "0"),
    todayTransactions: parseInt(todayStats?.count ?? "0"),
    todayProfit,
    totalProducts: parseInt(totalProductsRow?.count ?? "0"),
    lowStockCount: parseInt(lowStockRow?.count ?? "0"),
    expiryAlertCount: parseInt(expiryAlertRow?.count ?? "0"),
    monthSales: parseFloat(monthStats?.total ?? "0"),
    monthProfit,
    monthTransactions: parseInt(monthStats?.count ?? "0"),
  });
});

router.get("/dashboard/sales-chart", async (req, res): Promise<void> => {
  const parsed = GetSalesChartQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const branchCondition = parsed.data.branchId
    ? eq(salesTable.branchId, parsed.data.branchId)
    : sql`1=1`;

  const rows = await db
    .select({
      date: sql<string>`DATE(${salesTable.createdAt})::TEXT`,
      sales: sql<string>`COALESCE(SUM(${salesTable.total}), 0)`,
      count: sql<string>`CAST(COUNT(*) AS TEXT)`,
    })
    .from(salesTable)
    .where(and(branchCondition, gte(salesTable.createdAt, thirtyDaysAgo), sql`${salesTable.status} = 'completed'`))
    .groupBy(sql`DATE(${salesTable.createdAt})`)
    .orderBy(sql`DATE(${salesTable.createdAt})`);

  const salesByDate: Record<string, any> = {};
  for (const row of rows) {
    salesByDate[row.date] = { sales: parseFloat(row.sales), transactions: parseInt(row.count) };
  }

  const saleItemsData = await db
    .select({
      date: sql<string>`DATE(${salesTable.createdAt})::TEXT`,
      costPrice: productsTable.costPrice,
      quantity: saleItemsTable.quantity,
      lineTotal: saleItemsTable.lineTotal,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(saleItemsTable.saleId, salesTable.id))
    .innerJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(and(branchCondition, gte(salesTable.createdAt, thirtyDaysAgo), sql`${salesTable.status} = 'completed'`));

  const profitByDate: Record<string, number> = {};
  for (const item of saleItemsData) {
    const p = parseFloat(item.lineTotal) - parseFloat(item.costPrice) * item.quantity;
    profitByDate[item.date] = (profitByDate[item.date] ?? 0) + p;
  }

  const result = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    result.push({
      date: dateStr,
      sales: salesByDate[dateStr]?.sales ?? 0,
      profit: profitByDate[dateStr] ?? 0,
      transactions: salesByDate[dateStr]?.transactions ?? 0,
    });
  }

  res.json(result);
});

router.get("/dashboard/top-products", async (req, res): Promise<void> => {
  const parsed = GetTopProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const limit = parsed.data.limit ?? 10;
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const branchCondition = parsed.data.branchId
    ? eq(salesTable.branchId, parsed.data.branchId)
    : sql`1=1`;

  const products = await db
    .select({
      productId: saleItemsTable.productId,
      name: productsTable.name,
      category: productsTable.category,
      totalQuantity: sql<string>`CAST(SUM(${saleItemsTable.quantity}) AS TEXT)`,
      totalRevenue: sql<string>`SUM(${saleItemsTable.lineTotal})`,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(saleItemsTable.saleId, salesTable.id))
    .innerJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(and(branchCondition, gte(salesTable.createdAt, thirtyDaysAgo), sql`${salesTable.status} = 'completed'`))
    .groupBy(saleItemsTable.productId, productsTable.name, productsTable.category)
    .orderBy(sql`SUM(${saleItemsTable.lineTotal}) DESC`)
    .limit(limit);

  res.json(products.map(p => ({
    ...p,
    totalQuantity: parseInt(p.totalQuantity),
    totalRevenue: parseFloat(p.totalRevenue),
  })));
});

router.get("/dashboard/category-breakdown", async (req, res): Promise<void> => {
  const parsed = GetCategoryBreakdownQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const branchCondition = parsed.data.branchId
    ? eq(salesTable.branchId, parsed.data.branchId)
    : sql`1=1`;

  const rows = await db
    .select({
      category: productsTable.category,
      totalSales: sql<string>`SUM(${saleItemsTable.lineTotal})`,
      totalItems: sql<string>`CAST(SUM(${saleItemsTable.quantity}) AS TEXT)`,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(saleItemsTable.saleId, salesTable.id))
    .innerJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(and(branchCondition, gte(salesTable.createdAt, thirtyDaysAgo), sql`${salesTable.status} = 'completed'`))
    .groupBy(productsTable.category)
    .orderBy(sql`SUM(${saleItemsTable.lineTotal}) DESC`);

  const total = rows.reduce((acc, r) => acc + parseFloat(r.totalSales), 0);

  res.json(rows.map(r => ({
    category: r.category,
    totalSales: parseFloat(r.totalSales),
    totalItems: parseInt(r.totalItems),
    percentage: total > 0 ? Math.round((parseFloat(r.totalSales) / total) * 100) : 0,
  })));
});

export default router;
