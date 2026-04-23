import { Router, type IRouter, type Request, type Response } from "express";
import { db, customers, sales } from "@workspace/db";
import { and, desc, eq, sql } from "drizzle-orm";
import { logAudit, requireStore } from "../lib/storeContext";

const router: IRouter = Router();

const toNum = (v: unknown) => (v == null ? 0 : Number(v));

function serialize(c: typeof customers.$inferSelect, totalSpent = 0) {
  return {
    id: c.id,
    name: c.name,
    birthDate: c.birthDate,
    document: c.document,
    phone: c.phone,
    whatsapp: c.whatsapp,
    email: c.email,
    address: c.address,
    notes: c.notes,
    totalSpent,
    createdAt: c.createdAt.toISOString(),
  };
}

router.get("/customers", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const rows = await db
    .select({
      c: customers,
      total: sql<string>`COALESCE(SUM(${sales.total}), 0)`.as("total"),
    })
    .from(customers)
    .leftJoin(sales, and(eq(sales.customerId, customers.id), eq(sales.status, "paid")))
    .where(eq(customers.storeId, storeId))
    .groupBy(customers.id)
    .orderBy(desc(customers.createdAt));
  res.json(rows.map((r) => serialize(r.c, toNum(r.total))));
});

router.post("/customers", requireStore("admin", "manager", "seller"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const b = req.body ?? {};
  if (!b.name) {
    res.status(400).json({ error: "Nome obrigatório" });
    return;
  }
  const [c] = await db
    .insert(customers)
    .values({
      storeId,
      name: b.name,
      birthDate: b.birthDate ?? null,
      document: b.document ?? null,
      phone: b.phone ?? null,
      whatsapp: b.whatsapp ?? null,
      email: b.email ?? null,
      address: b.address ?? null,
      notes: b.notes ?? null,
    })
    .returning();
  await logAudit({ storeId, userId: req.user!.id, action: "create", entity: "customer", entityId: c.id, screen: "customers", ip: req.ip ?? null });
  res.json(serialize(c));
});

router.get("/customers/:customerId", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const customerId = req.params.customerId as string;
  const [c] = await db.select().from(customers).where(and(eq(customers.id, customerId), eq(customers.storeId, storeId)));
  if (!c) {
    res.status(404).json({ error: "Cliente não encontrado" });
    return;
  }
  const customerSales = await db
    .select()
    .from(sales)
    .where(and(eq(sales.customerId, customerId), eq(sales.storeId, storeId)))
    .orderBy(desc(sales.createdAt));
  const totalSpent = customerSales.filter((s) => s.status === "paid").reduce((sum, s) => sum + toNum(s.total), 0);
  res.json({
    ...serialize(c, totalSpent),
    sales: customerSales.map((s) => ({
      id: s.id,
      customerId: s.customerId,
      sellerId: s.sellerId,
      subtotal: toNum(s.subtotal),
      discount: toNum(s.discount),
      total: toNum(s.total),
      paymentMethod: s.paymentMethod,
      installments: s.installments,
      status: s.status,
      notes: s.notes,
      createdAt: s.createdAt.toISOString(),
    })),
  });
});

router.put("/customers/:customerId", requireStore("admin", "manager", "seller"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const customerId = req.params.customerId as string;
  const b = req.body ?? {};
  const updates: Record<string, unknown> = {};
  for (const k of ["name", "birthDate", "document", "phone", "whatsapp", "email", "address", "notes"]) if (k in b) updates[k] = b[k];
  const [c] = await db
    .update(customers)
    .set(updates)
    .where(and(eq(customers.id, customerId), eq(customers.storeId, storeId)))
    .returning();
  if (!c) {
    res.status(404).json({ error: "Cliente não encontrado" });
    return;
  }
  await logAudit({ storeId, userId: req.user!.id, action: "update", entity: "customer", entityId: customerId, screen: "customers", ip: req.ip ?? null });
  res.json(serialize(c));
});

router.delete("/customers/:customerId", requireStore("admin", "manager"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const customerId = req.params.customerId as string;
  await db.delete(customers).where(and(eq(customers.id, customerId), eq(customers.storeId, storeId)));
  await logAudit({ storeId, userId: req.user!.id, action: "delete", entity: "customer", entityId: customerId, screen: "customers", ip: req.ip ?? null });
  res.status(204).end();
});

export default router;
