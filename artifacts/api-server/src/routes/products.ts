import { Router, type IRouter } from "express";
import { eq, and, lte, sql } from "drizzle-orm";
import { db, productsTable, suppliersTable, branchesTable } from "@workspace/db";
import {
  ListProductsQueryParams,
  CreateProductBody,
  GetProductParams,
  GetProductByBarcodeParams,
  UpdateProductParams,
  UpdateProductBody,
  DeleteProductParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const formatProduct = (p: any) => ({
  ...p,
  costPrice: parseFloat(p.costPrice),
  sellingPrice: parseFloat(p.sellingPrice),
  createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
});

router.get("/products/barcode/:barcode", async (req, res): Promise<void> => {
  const params = GetProductByBarcodeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [product] = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      genericName: productsTable.genericName,
      barcode: productsTable.barcode,
      category: productsTable.category,
      description: productsTable.description,
      unit: productsTable.unit,
      costPrice: productsTable.costPrice,
      sellingPrice: productsTable.sellingPrice,
      minStockLevel: productsTable.minStockLevel,
      currentStock: productsTable.currentStock,
      expiryDate: productsTable.expiryDate,
      supplierId: productsTable.supplierId,
      supplierName: suppliersTable.name,
      branchId: productsTable.branchId,
      branchName: branchesTable.name,
      requiresPrescription: productsTable.requiresPrescription,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
    })
    .from(productsTable)
    .leftJoin(suppliersTable, eq(productsTable.supplierId, suppliersTable.id))
    .leftJoin(branchesTable, eq(productsTable.branchId, branchesTable.id))
    .where(eq(productsTable.barcode, params.data.barcode));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(formatProduct(product));
});

router.get("/products", async (req, res): Promise<void> => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { search, category, branchId, lowStock, nearExpiry } = parsed.data;

  const conditions = [];
  if (category) conditions.push(eq(productsTable.category, category));
  if (branchId) conditions.push(eq(productsTable.branchId, branchId));
  if (lowStock) conditions.push(lte(productsTable.currentStock, productsTable.minStockLevel));
  if (nearExpiry) {
    const ninetyDaysFromNow = new Date();
    ninetyDaysFromNow.setDate(ninetyDaysFromNow.getDate() + 90);
    conditions.push(lte(productsTable.expiryDate, ninetyDaysFromNow.toISOString().split("T")[0]));
  }
  if (search) {
    conditions.push(
      sql`(${productsTable.name} ILIKE ${"%" + search + "%"} OR ${productsTable.genericName} ILIKE ${"%" + search + "%"} OR ${productsTable.barcode} ILIKE ${"%" + search + "%"})`
    );
  }

  const products = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      genericName: productsTable.genericName,
      barcode: productsTable.barcode,
      category: productsTable.category,
      description: productsTable.description,
      unit: productsTable.unit,
      costPrice: productsTable.costPrice,
      sellingPrice: productsTable.sellingPrice,
      minStockLevel: productsTable.minStockLevel,
      currentStock: productsTable.currentStock,
      expiryDate: productsTable.expiryDate,
      supplierId: productsTable.supplierId,
      supplierName: suppliersTable.name,
      branchId: productsTable.branchId,
      branchName: branchesTable.name,
      requiresPrescription: productsTable.requiresPrescription,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
    })
    .from(productsTable)
    .leftJoin(suppliersTable, eq(productsTable.supplierId, suppliersTable.id))
    .leftJoin(branchesTable, eq(productsTable.branchId, branchesTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(productsTable.name);

  res.json(products.map(formatProduct));
});

router.post("/products", async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [product] = await db.insert(productsTable).values({
    ...parsed.data,
    costPrice: String(parsed.data.costPrice),
    sellingPrice: String(parsed.data.sellingPrice),
  }).returning();
  res.status(201).json(formatProduct(product));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [product] = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      genericName: productsTable.genericName,
      barcode: productsTable.barcode,
      category: productsTable.category,
      description: productsTable.description,
      unit: productsTable.unit,
      costPrice: productsTable.costPrice,
      sellingPrice: productsTable.sellingPrice,
      minStockLevel: productsTable.minStockLevel,
      currentStock: productsTable.currentStock,
      expiryDate: productsTable.expiryDate,
      supplierId: productsTable.supplierId,
      supplierName: suppliersTable.name,
      branchId: productsTable.branchId,
      branchName: branchesTable.name,
      requiresPrescription: productsTable.requiresPrescription,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
    })
    .from(productsTable)
    .leftJoin(suppliersTable, eq(productsTable.supplierId, suppliersTable.id))
    .leftJoin(branchesTable, eq(productsTable.branchId, branchesTable.id))
    .where(eq(productsTable.id, params.data.id));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(formatProduct(product));
});

router.patch("/products/:id", async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData: any = { ...parsed.data };
  if (parsed.data.costPrice != null) updateData.costPrice = String(parsed.data.costPrice);
  if (parsed.data.sellingPrice != null) updateData.sellingPrice = String(parsed.data.sellingPrice);

  const [product] = await db
    .update(productsTable)
    .set(updateData)
    .where(eq(productsTable.id, params.data.id))
    .returning();
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(formatProduct(product));
});

router.delete("/products/:id", async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [product] = await db
    .delete(productsTable)
    .where(eq(productsTable.id, params.data.id))
    .returning();
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
