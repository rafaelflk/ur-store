import { Router, type IRouter, type Request, type Response } from "express";
import { db, products, suppliers } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import { logAudit, requireStore } from "../lib/storeContext";

const router: IRouter = Router();

const toNum = (v: unknown) => (v == null ? 0 : Number(v));

function serializeProduct(p: typeof products.$inferSelect, supplierName?: string | null) {
  return {
    id: p.id,
    name: p.name,
    sku: p.sku,
    category: p.category,
    brand: p.brand,
    supplierId: p.supplierId,
    supplierName: supplierName ?? null,
    cost: toNum(p.cost),
    price: toNum(p.price),
    stock: p.stock,
    minStock: p.minStock,
    imageUrl: p.imageUrl,
    description: p.description,
    active: p.active,
    createdAt: p.createdAt.toISOString(),
  };
}

router.get("/products", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const rows = await db
    .select({ p: products, supplierName: suppliers.name })
    .from(products)
    .leftJoin(suppliers, eq(suppliers.id, products.supplierId))
    .where(eq(products.storeId, storeId))
    .orderBy(desc(products.createdAt));
  res.json(rows.map((r) => serializeProduct(r.p, r.supplierName)));
});

router.post("/products", requireStore("admin", "manager", "stock"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const b = req.body ?? {};
  if (!b.name || !b.sku) {
    res.status(400).json({ error: "Nome e SKU obrigatórios" });
    return;
  }
  const [p] = await db
    .insert(products)
    .values({
      storeId,
      name: b.name,
      sku: b.sku,
      category: b.category ?? null,
      brand: b.brand ?? null,
      supplierId: b.supplierId ?? null,
      cost: String(b.cost ?? 0),
      price: String(b.price ?? 0),
      stock: Number(b.stock ?? 0),
      minStock: Number(b.minStock ?? 0),
      imageUrl: b.imageUrl ?? null,
      description: b.description ?? null,
      active: b.active ?? true,
    })
    .returning();
  await logAudit({ storeId, userId: req.user!.id, action: "create", entity: "product", entityId: p.id, screen: "products", ip: req.ip ?? null });
  res.json(serializeProduct(p));
});

router.get("/products/:productId", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const productId = req.params.productId as string;
  const [row] = await db
    .select({ p: products, supplierName: suppliers.name })
    .from(products)
    .leftJoin(suppliers, eq(suppliers.id, products.supplierId))
    .where(and(eq(products.id, productId), eq(products.storeId, storeId)));
  if (!row) {
    res.status(404).json({ error: "Produto não encontrado" });
    return;
  }
  res.json(serializeProduct(row.p, row.supplierName));
});

router.put("/products/:productId", requireStore("admin", "manager", "stock"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const productId = req.params.productId as string;
  const b = req.body ?? {};
  const updates: Record<string, unknown> = {};
  for (const k of ["name", "sku", "category", "brand", "supplierId", "imageUrl", "description"]) if (k in b) updates[k] = b[k];
  if ("cost" in b) updates.cost = String(b.cost);
  if ("price" in b) updates.price = String(b.price);
  if ("stock" in b) updates.stock = Number(b.stock);
  if ("minStock" in b) updates.minStock = Number(b.minStock);
  if ("active" in b) updates.active = b.active;
  const [p] = await db
    .update(products)
    .set(updates)
    .where(and(eq(products.id, productId), eq(products.storeId, storeId)))
    .returning();
  if (!p) {
    res.status(404).json({ error: "Produto não encontrado" });
    return;
  }
  await logAudit({ storeId, userId: req.user!.id, action: "update", entity: "product", entityId: productId, screen: "products", ip: req.ip ?? null, details: updates });
  res.json(serializeProduct(p));
});

router.delete("/products/:productId", requireStore("admin", "manager"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const productId = req.params.productId as string;
  await db.delete(products).where(and(eq(products.id, productId), eq(products.storeId, storeId)));
  await logAudit({ storeId, userId: req.user!.id, action: "delete", entity: "product", entityId: productId, screen: "products", ip: req.ip ?? null });
  res.status(204).end();
});

export default router;
