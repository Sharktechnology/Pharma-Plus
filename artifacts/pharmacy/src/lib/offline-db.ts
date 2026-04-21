import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export interface QueuedSale {
  id?: number;
  localId: string;
  payload: any;
  createdAt: number;
  status: "pending" | "syncing" | "synced" | "failed";
  error?: string;
  syncedAt?: number;
}

export interface CachedProduct {
  id: number;
  data: any;
  cachedAt: number;
}

interface PharmaCareDB extends DBSchema {
  queuedSales: {
    key: number;
    value: QueuedSale;
    indexes: { "by-status": string; "by-localId": string };
  };
  products: {
    key: number;
    value: CachedProduct;
  };
  meta: {
    key: string;
    value: { key: string; value: any; updatedAt: number };
  };
}

let dbPromise: Promise<IDBPDatabase<PharmaCareDB>> | null = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<PharmaCareDB>("pharmacare-offline", 1, {
      upgrade(db) {
        const sales = db.createObjectStore("queuedSales", { keyPath: "id", autoIncrement: true });
        sales.createIndex("by-status", "status");
        sales.createIndex("by-localId", "localId", { unique: true });
        db.createObjectStore("products", { keyPath: "id" });
        db.createObjectStore("meta", { keyPath: "key" });
      },
    });
  }
  return dbPromise;
}

export async function cacheProducts(products: any[]) {
  const db = await getDB();
  const tx = db.transaction("products", "readwrite");
  await tx.store.clear();
  const now = Date.now();
  for (const p of products) {
    await tx.store.put({ id: p.id, data: p, cachedAt: now });
  }
  await tx.done;
  await setMeta("products_cached_at", now);
}

export async function getCachedProducts(): Promise<any[]> {
  const db = await getDB();
  const all = await db.getAll("products");
  return all.map(c => c.data);
}

export async function queueSale(payload: any): Promise<QueuedSale> {
  const db = await getDB();
  const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const sale: QueuedSale = {
    localId,
    payload,
    createdAt: Date.now(),
    status: "pending",
  };
  const id = await db.add("queuedSales", sale);
  return { ...sale, id: id as number };
}

export async function getPendingSales(): Promise<QueuedSale[]> {
  const db = await getDB();
  return (await db.getAll("queuedSales")).filter(s => s.status === "pending" || s.status === "failed");
}

export async function getAllQueuedSales(): Promise<QueuedSale[]> {
  const db = await getDB();
  return db.getAll("queuedSales");
}

export async function markSaleStatus(id: number, status: QueuedSale["status"], error?: string) {
  const db = await getDB();
  const sale = await db.get("queuedSales", id);
  if (!sale) return;
  sale.status = status;
  if (error) sale.error = error;
  if (status === "synced") sale.syncedAt = Date.now();
  await db.put("queuedSales", sale);
}

export async function deleteSyncedSales() {
  const db = await getDB();
  const all = await db.getAll("queuedSales");
  const tx = db.transaction("queuedSales", "readwrite");
  for (const s of all) {
    if (s.status === "synced" && s.id != null) await tx.store.delete(s.id);
  }
  await tx.done;
}

export async function setMeta(key: string, value: any) {
  const db = await getDB();
  await db.put("meta", { key, value, updatedAt: Date.now() });
}

export async function getMeta<T = any>(key: string): Promise<T | undefined> {
  const db = await getDB();
  const row = await db.get("meta", key);
  return row?.value as T | undefined;
}
