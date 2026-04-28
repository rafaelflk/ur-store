import { Router, type IRouter, type Request, type Response } from "express";
import { db, sales, saleItems, products, customers, usersTable } from "@workspace/db";
import { and, desc, eq, sql } from "drizzle-orm";
import { logAudit, requireStore } from "../lib/storeContext";

const router: IRouter = Router();

const toNum = (v: unknown) => (v == null ? 0 : Number(v));

function serializeSale(
  s: typeof sales.$inferSelect,
  extras: { customerName?: string | null; customerPhone?: string | null; customerDocument?: string | null; sellerName?: string | null } = {},
) {
  return {
    id: s.id,
    customerId: s.customerId,
    customerName: extras.customerName ?? null,
    customerPhone: extras.customerPhone ?? null,
    customerDocument: extras.customerDocument ?? null,
    sellerId: s.sellerId,
    sellerName: extras.sellerName ?? null,
    subtotal: toNum(s.subtotal),
    discount: toNum(s.discount),
    total: toNum(s.total),
    paymentMethod: s.paymentMethod,
    installments: s.installments,
    paidInstallments: s.paidInstallments,
    status: s.status,
    notes: s.notes,
    createdAt: s.createdAt.toISOString(),
  };
}

router.get("/sales", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const rows = await db
    .select({ s: sales, customerName: customers.name, customerPhone: customers.phone, customerDocument: customers.document, sellerFirst: usersTable.firstName, sellerLast: usersTable.lastName })
    .from(sales)
    .leftJoin(customers, eq(customers.id, sales.customerId))
    .leftJoin(usersTable, eq(usersTable.id, sales.sellerId))
    .where(eq(sales.storeId, storeId))
    .orderBy(desc(sales.createdAt));
  res.json(
    rows.map((r) =>
      serializeSale(r.s, {
        customerName: r.customerName,
        customerPhone: r.customerPhone,
        customerDocument: r.customerDocument,
        sellerName: r.sellerFirst ? `${r.sellerFirst} ${r.sellerLast ?? ""}`.trim() : null,
      }),
    ),
  );
});

router.post("/sales", requireStore("admin", "manager", "seller"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const userId = req.userId!;
  const b = req.body ?? {};
  if (!Array.isArray(b.items) || b.items.length === 0 || !b.paymentMethod) {
    res.status(400).json({ error: "Itens e forma de pagamento obrigatórios" });
    return;
  }
  let subtotal = 0;
  const itemRows: Array<{ productId: string; productName: string; quantity: number; unitPrice: number; unitCost: number }> = [];
  for (const it of b.items) {
    const [p] = await db.select().from(products).where(and(eq(products.id, it.productId), eq(products.storeId, storeId)));
    if (!p) {
      res.status(400).json({ error: `Produto ${it.productId} não encontrado` });
      return;
    }
    const qty = Number(it.quantity);
    const unitPrice = it.unitPrice != null ? Number(it.unitPrice) : toNum(p.price);
    subtotal += qty * unitPrice;
    itemRows.push({ productId: p.id, productName: p.name, quantity: qty, unitPrice, unitCost: toNum(p.cost) });
  }
  const discount = Number(b.discount ?? 0);
  const total = Math.max(0, subtotal - discount);
  const status = b.status ?? "paid";

  const [sale] = await db
    .insert(sales)
    .values({
      storeId,
      customerId: b.customerId ?? null,
      sellerId: userId,
      subtotal: subtotal.toFixed(2),
      discount: discount.toFixed(2),
      total: total.toFixed(2),
      paymentMethod: b.paymentMethod,
      installments: Number(b.installments ?? 1),
      status,
      notes: b.notes ?? null,
    })
    .returning();

  for (const it of itemRows) {
    await db.insert(saleItems).values({
      saleId: sale.id,
      productId: it.productId,
      productName: it.productName,
      quantity: it.quantity,
      unitPrice: it.unitPrice.toFixed(2),
      unitCost: it.unitCost.toFixed(2),
    });
    if (status !== "cancelled") {
      await db
        .update(products)
        .set({ stock: sql`${products.stock} - ${it.quantity}` })
        .where(eq(products.id, it.productId));
    }
  }

  await logAudit({ storeId, userId, action: "create", entity: "sale", entityId: sale.id, screen: "sales", ip: req.ip ?? null });
  res.json(serializeSale(sale));
});

router.get("/sales/:saleId", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const saleId = req.params.saleId as string;
  const [row] = await db
    .select({ s: sales, customerName: customers.name, customerPhone: customers.phone, customerDocument: customers.document, sellerFirst: usersTable.firstName, sellerLast: usersTable.lastName })
    .from(sales)
    .leftJoin(customers, eq(customers.id, sales.customerId))
    .leftJoin(usersTable, eq(usersTable.id, sales.sellerId))
    .where(and(eq(sales.id, saleId), eq(sales.storeId, storeId)));
  if (!row) {
    res.status(404).json({ error: "Venda não encontrada" });
    return;
  }
  const items = await db.select().from(saleItems).where(eq(saleItems.saleId, saleId));
  res.json({
    ...serializeSale(row.s, { customerName: row.customerName, customerPhone: row.customerPhone, customerDocument: row.customerDocument, sellerName: row.sellerFirst ? `${row.sellerFirst} ${row.sellerLast ?? ""}`.trim() : null }),
    items: items.map((i) => ({
      productId: i.productId,
      productName: i.productName,
      quantity: i.quantity,
      unitPrice: toNum(i.unitPrice),
    })),
  });
});

router.put("/sales/:saleId/pay-installment", requireStore("admin", "manager", "seller", "finance"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const saleId = req.params.saleId as string;
  const [existing] = await db.select().from(sales).where(and(eq(sales.id, saleId), eq(sales.storeId, storeId)));
  if (!existing) {
    res.status(404).json({ error: "Venda não encontrada" });
    return;
  }
  if (existing.paidInstallments >= existing.installments) {
    res.status(400).json({ error: "Todas as parcelas já foram pagas" });
    return;
  }
  const newPaid = existing.paidInstallments + 1;
  const newStatus = newPaid >= existing.installments ? "paid" : existing.status;
  const [s] = await db
    .update(sales)
    .set({ paidInstallments: newPaid, status: newStatus })
    .where(eq(sales.id, saleId))
    .returning();
  await logAudit({ storeId, userId: req.userId!, action: "pay_installment", entity: "sale", entityId: saleId, screen: "sales", ip: req.ip ?? null, details: { paidInstallments: newPaid } });
  res.json(serializeSale(s));
});

router.put("/sales/:saleId/status", requireStore("admin", "manager", "seller", "finance"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const saleId = req.params.saleId as string;
  const { status } = req.body ?? {};
  if (!["pending", "paid", "cancelled"].includes(status)) {
    res.status(400).json({ error: "Status inválido" });
    return;
  }
  const [existing] = await db.select().from(sales).where(and(eq(sales.id, saleId), eq(sales.storeId, storeId)));
  if (!existing) {
    res.status(404).json({ error: "Venda não encontrada" });
    return;
  }
  if (existing.status !== "cancelled" && status === "cancelled") {
    const items = await db.select().from(saleItems).where(eq(saleItems.saleId, saleId));
    for (const it of items) {
      await db
        .update(products)
        .set({ stock: sql`${products.stock} + ${it.quantity}` })
        .where(eq(products.id, it.productId));
    }
  }
  const [s] = await db.update(sales).set({ status }).where(eq(sales.id, saleId)).returning();
  await logAudit({ storeId, userId: req.userId!, action: "update_status", entity: "sale", entityId: saleId, screen: "sales", ip: req.ip ?? null, details: { status } });
  res.json(serializeSale(s));
});

export default router;
