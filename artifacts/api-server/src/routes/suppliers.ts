import { Router, type IRouter, type Request, type Response } from "express";
import { db, suppliers } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import { logAudit, requireStore } from "../lib/storeContext";

const router: IRouter = Router();

function serialize(s: typeof suppliers.$inferSelect) {
  return {
    id: s.id,
    name: s.name,
    tradeName: s.tradeName,
    document: s.document,
    phone: s.phone,
    email: s.email,
    address: s.address,
    productsSupplied: s.productsSupplied,
    createdAt: s.createdAt.toISOString(),
  };
}

router.get("/suppliers", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const rows = await db.select().from(suppliers).where(eq(suppliers.storeId, storeId)).orderBy(desc(suppliers.createdAt));
  res.json(rows.map(serialize));
});

router.post("/suppliers", requireStore("admin", "manager", "stock"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const b = req.body ?? {};
  if (!b.name) {
    res.status(400).json({ error: "Nome obrigatório" });
    return;
  }
  const [s] = await db
    .insert(suppliers)
    .values({
      storeId,
      name: b.name,
      tradeName: b.tradeName ?? null,
      document: b.document ?? null,
      phone: b.phone ?? null,
      email: b.email ?? null,
      address: b.address ?? null,
      productsSupplied: b.productsSupplied ?? null,
    })
    .returning();
  await logAudit({ storeId, userId: req.user!.id, action: "create", entity: "supplier", entityId: s.id, screen: "suppliers", ip: req.ip ?? null });
  res.json(serialize(s));
});

router.put("/suppliers/:supplierId", requireStore("admin", "manager", "stock"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const supplierId = req.params.supplierId as string;
  const b = req.body ?? {};
  const updates: Record<string, unknown> = {};
  for (const k of ["name", "tradeName", "document", "phone", "email", "address", "productsSupplied"]) if (k in b) updates[k] = b[k];
  const [s] = await db
    .update(suppliers)
    .set(updates)
    .where(and(eq(suppliers.id, supplierId), eq(suppliers.storeId, storeId)))
    .returning();
  if (!s) {
    res.status(404).json({ error: "Fornecedor não encontrado" });
    return;
  }
  await logAudit({ storeId, userId: req.user!.id, action: "update", entity: "supplier", entityId: supplierId, screen: "suppliers", ip: req.ip ?? null });
  res.json(serialize(s));
});

router.delete("/suppliers/:supplierId", requireStore("admin", "manager"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const supplierId = req.params.supplierId as string;
  await db.delete(suppliers).where(and(eq(suppliers.id, supplierId), eq(suppliers.storeId, storeId)));
  await logAudit({ storeId, userId: req.user!.id, action: "delete", entity: "supplier", entityId: supplierId, screen: "suppliers", ip: req.ip ?? null });
  res.status(204).end();
});

export default router;
