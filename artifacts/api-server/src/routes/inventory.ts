import { Router, type IRouter } from "express";
import { eq, and, lte, sql } from "drizzle-orm";
import { db, inventoryMovementsTable, productsTable, branchesTable, usersTable } from "@workspace/db";
import {
  ListInventoryMovementsQueryParams,
  CreateInventoryMovementBody,
  GetExpiryAlertsQueryParams,
  GetLowStockAlertsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/inventory", async (req, res): Promise<void> => {
  const parsed = ListInventoryMovementsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { productId, branchId, type } = parsed.data;
  const conditions = [];
  if (productId) conditions.push(eq(inventoryMovementsTable.productId, productId));
  if (branchId) conditions.push(eq(inventoryMovementsTable.branchId, branchId));
  if (type) conditions.push(eq(inventoryMovementsTable.type, type as any));

  const movements = await db
    .select({
      id: inventoryMovementsTable.id,
      productId: inventoryMovementsTable.productId,
      productName: productsTable.name,
      branchId: inventoryMovementsTable.branchId,
      branchName: branchesTable.name,
      type: inventoryMovementsTable.type,
      quantity: inventoryMovementsTable.quantity,
      quantityBefore: inventoryMovementsTable.quantityBefore,
      quantityAfter: inventoryMovementsTable.quantityAfter,
      notes: inventoryMovementsTable.notes,
      referenceId: inventoryMovementsTable.referenceId,
      userId: inventoryMovementsTable.userId,
      userName: usersTable.fullName,
      createdAt: inventoryMovementsTable.createdAt,
    })
    .from(inventoryMovementsTable)
    .leftJoin(productsTable, eq(inventoryMovementsTable.productId, productsTable.id))
    .leftJoin(branchesTable, eq(inventoryMovementsTable.branchId, branchesTable.id))
    .leftJoin(usersTable, eq(inventoryMovementsTable.userId, usersTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(sql`${inventoryMovementsTable.createdAt} DESC`);

  res.json(movements.map(m => ({ ...m, createdAt: m.createdAt instanceof Date ? m.createdAt.toISOString() : m.createdAt })));
});

router.post("/inventory", async (req, res): Promise<void> => {
  const parsed = CreateInventoryMovementBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { productId, quantity, type, branchId, notes } = parsed.data;

  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const quantityBefore = product.currentStock;
  let quantityAfter = quantityBefore;

  if (type === "stock_in" || type === "return") {
    quantityAfter = quantityBefore + quantity;
  } else if (type === "stock_out" || type === "adjustment") {
    quantityAfter = Math.max(0, quantityBefore - quantity);
  }

  await db.update(productsTable).set({ currentStock: quantityAfter }).where(eq(productsTable.id, productId));

  const [movement] = await db
    .insert(inventoryMovementsTable)
    .values({ productId, quantity, quantityBefore, quantityAfter, type: type as any, branchId, notes })
    .returning();

  res.status(201).json({
    ...movement,
    productName: product.name,
    branchName: null,
    userName: null,
    createdAt: movement.createdAt instanceof Date ? movement.createdAt.toISOString() : movement.createdAt,
  });
});

router.get("/inventory/expiry-alerts", async (req, res): Promise<void> => {
  const parsed = GetExpiryAlertsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const today = new Date().toISOString().split("T")[0];
  const ninetyDays = new Date();
  ninetyDays.setDate(ninetyDays.getDate() + 90);
  const ninetyDaysStr = ninetyDays.toISOString().split("T")[0];

  const conditions: any[] = [sql`${productsTable.expiryDate} IS NOT NULL`, lte(productsTable.expiryDate, ninetyDaysStr)];
  if (parsed.data.branchId) conditions.push(eq(productsTable.branchId, parsed.data.branchId));

  const products = await db
    .select({
      id: productsTable.id,
      productId: productsTable.id,
      name: productsTable.name,
      barcode: productsTable.barcode,
      category: productsTable.category,
      currentStock: productsTable.currentStock,
      expiryDate: productsTable.expiryDate,
      branchId: productsTable.branchId,
      branchName: branchesTable.name,
    })
    .from(productsTable)
    .leftJoin(branchesTable, eq(productsTable.branchId, branchesTable.id))
    .where(and(...conditions))
    .orderBy(productsTable.expiryDate);

  const alerts = products.map(p => {
    const expiry = new Date(p.expiryDate!);
    const todayDate = new Date(today);
    const diffTime = expiry.getTime() - todayDate.getTime();
    const daysUntilExpiry = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    let status: "expired" | "critical" | "warning" = "warning";
    if (daysUntilExpiry <= 0) status = "expired";
    else if (daysUntilExpiry <= 30) status = "critical";
    return { ...p, daysUntilExpiry, status };
  });

  res.json(alerts);
});

router.get("/inventory/low-stock-alerts", async (req, res): Promise<void> => {
  const parsed = GetLowStockAlertsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const conditions: any[] = [sql`${productsTable.currentStock} <= ${productsTable.minStockLevel}`];
  if (parsed.data.branchId) conditions.push(eq(productsTable.branchId, parsed.data.branchId));

  const products = await db
    .select({
      id: productsTable.id,
      productId: productsTable.id,
      name: productsTable.name,
      barcode: productsTable.barcode,
      category: productsTable.category,
      currentStock: productsTable.currentStock,
      minStockLevel: productsTable.minStockLevel,
      branchId: productsTable.branchId,
      branchName: branchesTable.name,
      supplierName: sql<string>`(SELECT name FROM suppliers WHERE id = ${productsTable.supplierId})`,
    })
    .from(productsTable)
    .leftJoin(branchesTable, eq(productsTable.branchId, branchesTable.id))
    .where(and(...conditions))
    .orderBy(productsTable.currentStock);

  res.json(products);
});

export default router;
