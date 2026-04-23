import { Router, type IRouter, type Request, type Response } from "express";
import { db, expenses } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import { logAudit, requireStore } from "../lib/storeContext";

const router: IRouter = Router();

const toNum = (v: unknown) => (v == null ? 0 : Number(v));

function serialize(e: typeof expenses.$inferSelect) {
  return {
    id: e.id,
    description: e.description,
    category: e.category,
    amount: toNum(e.amount),
    dueDate: e.dueDate,
    status: e.status,
    notes: e.notes,
    createdAt: e.createdAt.toISOString(),
  };
}

router.get("/expenses", requireStore("admin", "manager", "finance"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const rows = await db.select().from(expenses).where(eq(expenses.storeId, storeId)).orderBy(desc(expenses.dueDate));
  res.json(rows.map(serialize));
});

router.post("/expenses", requireStore("admin", "manager", "finance"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const b = req.body ?? {};
  if (!b.description || !b.category || b.amount == null || !b.dueDate) {
    res.status(400).json({ error: "Campos obrigatórios" });
    return;
  }
  const [e] = await db
    .insert(expenses)
    .values({
      storeId,
      description: b.description,
      category: b.category,
      amount: String(b.amount),
      dueDate: b.dueDate,
      status: b.status ?? "pending",
      notes: b.notes ?? null,
    })
    .returning();
  await logAudit({ storeId, userId: req.user!.id, action: "create", entity: "expense", entityId: e.id, screen: "expenses", ip: req.ip ?? null });
  res.json(serialize(e));
});

router.put("/expenses/:expenseId", requireStore("admin", "manager", "finance"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const expenseId = req.params.expenseId as string;
  const b = req.body ?? {};
  const updates: Record<string, unknown> = {};
  for (const k of ["description", "category", "dueDate", "status", "notes"]) if (k in b) updates[k] = b[k];
  if ("amount" in b) updates.amount = String(b.amount);
  const [e] = await db
    .update(expenses)
    .set(updates)
    .where(and(eq(expenses.id, expenseId), eq(expenses.storeId, storeId)))
    .returning();
  if (!e) {
    res.status(404).json({ error: "Despesa não encontrada" });
    return;
  }
  await logAudit({ storeId, userId: req.user!.id, action: "update", entity: "expense", entityId: expenseId, screen: "expenses", ip: req.ip ?? null });
  res.json(serialize(e));
});

router.delete("/expenses/:expenseId", requireStore("admin", "manager", "finance"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const expenseId = req.params.expenseId as string;
  await db.delete(expenses).where(and(eq(expenses.id, expenseId), eq(expenses.storeId, storeId)));
  await logAudit({ storeId, userId: req.user!.id, action: "delete", entity: "expense", entityId: expenseId, screen: "expenses", ip: req.ip ?? null });
  res.status(204).end();
});

export default router;
