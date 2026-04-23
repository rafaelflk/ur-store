import { Router, type IRouter, type Request, type Response } from "express";
import { db, sales, saleItems, products, customers, expenses } from "@workspace/db";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { requireStore } from "../lib/storeContext";

const router: IRouter = Router();

const toNum = (v: unknown) => (v == null ? 0 : Number(v));

router.get("/dashboard/summary", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [{ todayTotal }] = await db
    .select({ todayTotal: sql<string>`COALESCE(SUM(${sales.total}), 0)` })
    .from(sales)
    .where(and(eq(sales.storeId, storeId), eq(sales.status, "paid"), gte(sales.createdAt, startOfDay)));

  const [{ monthTotal }] = await db
    .select({ monthTotal: sql<string>`COALESCE(SUM(${sales.total}), 0)` })
    .from(sales)
    .where(and(eq(sales.storeId, storeId), eq(sales.status, "paid"), gte(sales.createdAt, startOfMonth)));

  const [{ profit }] = await db
    .select({ profit: sql<string>`COALESCE(SUM((${saleItems.unitPrice} - ${saleItems.unitCost}) * ${saleItems.quantity}), 0)` })
    .from(saleItems)
    .innerJoin(sales, eq(sales.id, saleItems.saleId))
    .where(and(eq(sales.storeId, storeId), eq(sales.status, "paid"), gte(sales.createdAt, startOfMonth)));

  const [{ expensesMonth }] = await db
    .select({ expensesMonth: sql<string>`COALESCE(SUM(${expenses.amount}), 0)` })
    .from(expenses)
    .where(and(eq(expenses.storeId, storeId), gte(expenses.createdAt, startOfMonth)));

  const [{ lowStockCount }] = await db
    .select({ lowStockCount: sql<number>`COUNT(*)::int` })
    .from(products)
    .where(and(eq(products.storeId, storeId), sql`${products.stock} <= ${products.minStock}`));

  const [{ customerCount }] = await db
    .select({ customerCount: sql<number>`COUNT(*)::int` })
    .from(customers)
    .where(eq(customers.storeId, storeId));

  const [{ productCount }] = await db
    .select({ productCount: sql<number>`COUNT(*)::int` })
    .from(products)
    .where(eq(products.storeId, storeId));

  const [{ pendingSalesCount }] = await db
    .select({ pendingSalesCount: sql<number>`COUNT(*)::int` })
    .from(sales)
    .where(and(eq(sales.storeId, storeId), eq(sales.status, "pending")));

  res.json({
    salesToday: toNum(todayTotal),
    salesMonth: toNum(monthTotal),
    profitMonth: toNum(profit),
    expensesMonth: toNum(expensesMonth),
    lowStockCount,
    customerCount,
    productCount,
    pendingSalesCount,
  });
});

router.get("/dashboard/sales-trend", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const days = Math.min(90, Math.max(7, Number(req.query.days ?? 30)));
  const from = new Date();
  from.setDate(from.getDate() - days + 1);
  from.setHours(0, 0, 0, 0);
  const rows = await db
    .select({
      date: sql<string>`TO_CHAR(${sales.createdAt}, 'YYYY-MM-DD')`,
      total: sql<string>`COALESCE(SUM(${sales.total}), 0)`,
    })
    .from(sales)
    .where(and(eq(sales.storeId, storeId), eq(sales.status, "paid"), gte(sales.createdAt, from)))
    .groupBy(sql`TO_CHAR(${sales.createdAt}, 'YYYY-MM-DD')`)
    .orderBy(sql`TO_CHAR(${sales.createdAt}, 'YYYY-MM-DD')`);
  const map = new Map(rows.map((r) => [r.date, toNum(r.total)]));
  const out: Array<{ date: string; total: number }> = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(from);
    d.setDate(from.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    out.push({ date: key, total: map.get(key) ?? 0 });
  }
  res.json(out);
});

router.get("/dashboard/top-products", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const limit = Math.min(20, Math.max(1, Number(req.query.limit ?? 5)));
  const rows = await db
    .select({
      productId: saleItems.productId,
      productName: saleItems.productName,
      quantitySold: sql<number>`SUM(${saleItems.quantity})::int`,
      revenue: sql<string>`SUM(${saleItems.quantity} * ${saleItems.unitPrice})`,
    })
    .from(saleItems)
    .innerJoin(sales, eq(sales.id, saleItems.saleId))
    .where(and(eq(sales.storeId, storeId), eq(sales.status, "paid")))
    .groupBy(saleItems.productId, saleItems.productName)
    .orderBy(sql`SUM(${saleItems.quantity}) DESC`)
    .limit(limit);
  res.json(rows.map((r) => ({ productId: r.productId, productName: r.productName, quantitySold: r.quantitySold, revenue: toNum(r.revenue) })));
});

router.get("/dashboard/low-stock", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.storeId, storeId), sql`${products.stock} <= ${products.minStock}`))
    .orderBy(products.stock)
    .limit(20);
  res.json(rows.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    cost: toNum(p.cost),
    price: toNum(p.price),
    stock: p.stock,
    minStock: p.minStock,
    imageUrl: p.imageUrl,
    description: p.description,
    active: p.active,
    createdAt: p.createdAt.toISOString(),
  })));
});

router.get("/dashboard/recent-sales", requireStore(), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 10)));
  const rows = await db
    .select({ s: sales, customerName: customers.name })
    .from(sales)
    .leftJoin(customers, eq(customers.id, sales.customerId))
    .where(eq(sales.storeId, storeId))
    .orderBy(desc(sales.createdAt))
    .limit(limit);
  res.json(rows.map((r) => ({
    id: r.s.id,
    customerId: r.s.customerId,
    customerName: r.customerName,
    sellerId: r.s.sellerId,
    subtotal: toNum(r.s.subtotal),
    discount: toNum(r.s.discount),
    total: toNum(r.s.total),
    paymentMethod: r.s.paymentMethod,
    installments: r.s.installments,
    status: r.s.status,
    notes: r.s.notes,
    createdAt: r.s.createdAt.toISOString(),
  })));
});

export default router;
