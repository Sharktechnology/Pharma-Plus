import { Router, type IRouter } from "express";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { db, salesTable, saleItemsTable, productsTable, usersTable, branchesTable, inventoryMovementsTable } from "@workspace/db";
import {
  ListSalesQueryParams,
  CreateSaleBody,
  GetSaleParams,
  VoidSaleParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const formatSale = (s: any) => ({
  ...s,
  subtotal: parseFloat(s.subtotal),
  discountPercent: parseFloat(s.discountPercent),
  discountAmount: parseFloat(s.discountAmount),
  total: parseFloat(s.total),
  createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : s.createdAt,
});

const generateReceiptNumber = () => {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `RX${y}${m}${d}-${rand}`;
};

router.get("/sales", async (req, res): Promise<void> => {
  const parsed = ListSalesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { branchId, dateFrom, dateTo, cashierId } = parsed.data;
  const conditions = [];
  if (branchId) conditions.push(eq(salesTable.branchId, branchId));
  if (cashierId) conditions.push(eq(salesTable.cashierId, cashierId));
  if (dateFrom) conditions.push(gte(salesTable.createdAt, new Date(dateFrom)));
  if (dateTo) {
    const toDate = new Date(dateTo);
    toDate.setHours(23, 59, 59, 999);
    conditions.push(lte(salesTable.createdAt, toDate));
  }

  const sales = await db
    .select({
      id: salesTable.id,
      receiptNumber: salesTable.receiptNumber,
      branchId: salesTable.branchId,
      branchName: branchesTable.name,
      cashierId: salesTable.cashierId,
      cashierName: usersTable.fullName,
      customerName: salesTable.customerName,
      subtotal: salesTable.subtotal,
      discountPercent: salesTable.discountPercent,
      discountAmount: salesTable.discountAmount,
      total: salesTable.total,
      paymentMethod: salesTable.paymentMethod,
      status: salesTable.status,
      notes: salesTable.notes,
      createdAt: salesTable.createdAt,
    })
    .from(salesTable)
    .leftJoin(usersTable, eq(salesTable.cashierId, usersTable.id))
    .leftJoin(branchesTable, eq(salesTable.branchId, branchesTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(sql`${salesTable.createdAt} DESC`);

  res.json(sales.map(formatSale));
});

router.post("/sales", async (req, res): Promise<void> => {
  const parsed = CreateSaleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { items, cashierId, branchId, customerName, paymentMethod, discountPercent = 0, notes } = parsed.data;

  let subtotal = 0;
  const enrichedItems: any[] = [];
  for (const item of items) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
    if (!product) {
      res.status(400).json({ error: `Product ${item.productId} not found` });
      return;
    }
    if (product.currentStock < item.quantity) {
      res.status(400).json({ error: `Insufficient stock for ${product.name}` });
      return;
    }
    const itemDiscount = item.discountPercent ?? 0;
    const lineTotal = item.unitPrice * item.quantity * (1 - itemDiscount / 100);
    subtotal += lineTotal;
    enrichedItems.push({ ...item, product, lineTotal, discountPercent: itemDiscount });
  }

  const discountAmount = subtotal * (discountPercent / 100);
  const total = subtotal - discountAmount;

  const receiptNumber = generateReceiptNumber();

  const [sale] = await db
    .insert(salesTable)
    .values({
      receiptNumber,
      branchId,
      cashierId,
      customerName,
      subtotal: String(subtotal),
      discountPercent: String(discountPercent),
      discountAmount: String(discountAmount),
      total: String(total),
      paymentMethod,
      status: "completed",
      notes,
    })
    .returning();

  for (const item of enrichedItems) {
    await db.insert(saleItemsTable).values({
      saleId: sale.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: String(item.unitPrice),
      discountPercent: String(item.discountPercent),
      lineTotal: String(item.lineTotal),
    });

    const newStock = item.product.currentStock - item.quantity;
    await db.update(productsTable).set({ currentStock: newStock }).where(eq(productsTable.id, item.productId));

    await db.insert(inventoryMovementsTable).values({
      productId: item.productId,
      branchId,
      type: "sale",
      quantity: item.quantity,
      quantityBefore: item.product.currentStock,
      quantityAfter: newStock,
      referenceId: sale.id,
      notes: `Sale #${receiptNumber}`,
    });
  }

  const [cashier] = await db.select().from(usersTable).where(eq(usersTable.id, cashierId));
  const [branch] = branchId ? await db.select().from(branchesTable).where(eq(branchesTable.id, branchId)) : [null];

  res.status(201).json(formatSale({
    ...sale,
    cashierName: cashier?.fullName ?? "Unknown",
    branchName: branch?.name ?? null,
  }));
});

router.get("/sales/:id", async (req, res): Promise<void> => {
  const params = GetSaleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sale] = await db
    .select({
      id: salesTable.id,
      receiptNumber: salesTable.receiptNumber,
      branchId: salesTable.branchId,
      branchName: branchesTable.name,
      cashierId: salesTable.cashierId,
      cashierName: usersTable.fullName,
      customerName: salesTable.customerName,
      subtotal: salesTable.subtotal,
      discountPercent: salesTable.discountPercent,
      discountAmount: salesTable.discountAmount,
      total: salesTable.total,
      paymentMethod: salesTable.paymentMethod,
      status: salesTable.status,
      notes: salesTable.notes,
      createdAt: salesTable.createdAt,
    })
    .from(salesTable)
    .leftJoin(usersTable, eq(salesTable.cashierId, usersTable.id))
    .leftJoin(branchesTable, eq(salesTable.branchId, branchesTable.id))
    .where(eq(salesTable.id, params.data.id));

  if (!sale) {
    res.status(404).json({ error: "Sale not found" });
    return;
  }

  const items = await db
    .select({
      id: saleItemsTable.id,
      productId: saleItemsTable.productId,
      productName: productsTable.name,
      barcode: productsTable.barcode,
      quantity: saleItemsTable.quantity,
      unitPrice: saleItemsTable.unitPrice,
      discountPercent: saleItemsTable.discountPercent,
      lineTotal: saleItemsTable.lineTotal,
    })
    .from(saleItemsTable)
    .leftJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(eq(saleItemsTable.saleId, params.data.id));

  res.json({
    ...formatSale(sale),
    items: items.map(i => ({
      ...i,
      unitPrice: parseFloat(i.unitPrice),
      discountPercent: parseFloat(i.discountPercent),
      lineTotal: parseFloat(i.lineTotal),
    })),
  });
});

router.post("/sales/:id/void", async (req, res): Promise<void> => {
  const params = VoidSaleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sale] = await db.select().from(salesTable).where(eq(salesTable.id, params.data.id));
  if (!sale) {
    res.status(404).json({ error: "Sale not found" });
    return;
  }
  if (sale.status === "voided") {
    res.status(400).json({ error: "Sale already voided" });
    return;
  }

  const items = await db.select().from(saleItemsTable).where(eq(saleItemsTable.saleId, params.data.id));

  for (const item of items) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
    if (product) {
      const newStock = product.currentStock + item.quantity;
      await db.update(productsTable).set({ currentStock: newStock }).where(eq(productsTable.id, item.productId));
      await db.insert(inventoryMovementsTable).values({
        productId: item.productId,
        branchId: sale.branchId,
        type: "return",
        quantity: item.quantity,
        quantityBefore: product.currentStock,
        quantityAfter: newStock,
        referenceId: sale.id,
        notes: `Voided sale #${sale.receiptNumber}`,
      });
    }
  }

  const [updated] = await db
    .update(salesTable)
    .set({ status: "voided" })
    .where(eq(salesTable.id, params.data.id))
    .returning();

  const [cashier] = await db.select().from(usersTable).where(eq(usersTable.id, updated.cashierId));
  const [branch] = updated.branchId ? await db.select().from(branchesTable).where(eq(branchesTable.id, updated.branchId)) : [null];

  res.json(formatSale({
    ...updated,
    cashierName: cashier?.fullName ?? "Unknown",
    branchName: branch?.name ?? null,
  }));
});

export default router;
