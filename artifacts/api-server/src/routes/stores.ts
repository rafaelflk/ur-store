import { Router, type IRouter, type Request, type Response } from "express";
import { db, stores, storeMembers, storeJoinRequests, userPreferences } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import { getActiveStoreFor, logAudit, requireAuth, requireStore, genStoreCode } from "../lib/storeContext";

const router: IRouter = Router();

router.get("/stores", requireAuth, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const rows = await db
    .select({
      store: stores,
      role: storeMembers.role,
      status: storeMembers.status,
    })
    .from(storeMembers)
    .innerJoin(stores, eq(storeMembers.storeId, stores.id))
    .where(eq(storeMembers.userId, userId))
    .orderBy(desc(stores.createdAt));
  res.json(rows.map((r) => ({ store: { ...r.store, createdAt: r.store.createdAt.toISOString() }, role: r.role, status: r.status })));
});

router.post("/stores", requireAuth, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { name, address, phone, whatsapp, instagram, hours, primaryColor } = req.body ?? {};
  if (!name || typeof name !== "string") {
    res.status(400).json({ error: "Nome é obrigatório" });
    return;
  }
  let code = genStoreCode();
  for (let i = 0; i < 5; i++) {
    const [exists] = await db.select().from(stores).where(eq(stores.code, code));
    if (!exists) break;
    code = genStoreCode();
  }
  const [store] = await db
    .insert(stores)
    .values({
      name,
      code,
      address: address ?? null,
      phone: phone ?? null,
      whatsapp: whatsapp ?? null,
      instagram: instagram ?? null,
      hours: hours ?? null,
      primaryColor: primaryColor ?? null,
      ownerEmail: null,
      ownerUserId: userId,
    })
    .returning();
  await db.insert(storeMembers).values({ storeId: store.id, userId, role: "admin", status: "active" });
  await db
    .insert(userPreferences)
    .values({ userId, activeStoreId: store.id })
    .onConflictDoUpdate({ target: userPreferences.userId, set: { activeStoreId: store.id } });
  await logAudit({ storeId: store.id, userId, action: "create", entity: "store", entityId: store.id, screen: "onboarding", ip: req.ip ?? null });
  res.json({ ...store, createdAt: store.createdAt.toISOString() });
});

router.delete("/stores/:storeId", requireAuth, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { storeId } = req.params;
  const [member] = await db
    .select()
    .from(storeMembers)
    .where(and(eq(storeMembers.storeId, storeId), eq(storeMembers.userId, userId)));
  if (!member || member.role !== "admin") {
    res.status(403).json({ error: "Apenas administradores podem excluir a loja" });
    return;
  }
  const [store] = await db.select().from(stores).where(eq(stores.id, storeId));
  if (!store) {
    res.status(404).json({ error: "Loja não encontrada" });
    return;
  }
  await db.delete(stores).where(eq(stores.id, storeId));
  res.status(204).end();
});

router.get("/stores/active", requireAuth, async (req: Request, res: Response) => {
  const ctx = await getActiveStoreFor(req.userId!);
  if (!ctx) {
    res.json({ store: null, role: null });
    return;
  }
  res.json({ store: { ...ctx.store, createdAt: ctx.store.createdAt.toISOString() }, role: ctx.role });
});

router.put("/stores/active", requireAuth, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { storeId } = req.body ?? {};
  if (!storeId) {
    res.status(400).json({ error: "storeId obrigatório" });
    return;
  }
  const [member] = await db
    .select()
    .from(storeMembers)
    .where(and(eq(storeMembers.userId, userId), eq(storeMembers.storeId, storeId)));
  if (!member || member.status !== "active") {
    res.status(403).json({ error: "Você não é membro ativo desta loja" });
    return;
  }
  await db
    .insert(userPreferences)
    .values({ userId, activeStoreId: storeId })
    .onConflictDoUpdate({ target: userPreferences.userId, set: { activeStoreId: storeId } });
  res.json({ success: true });
});

router.post("/stores/join-requests", requireAuth, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { code, ownerEmail } = req.body ?? {};
  if (!code && !ownerEmail) {
    res.status(400).json({ error: "Informe código ou e-mail do dono" });
    return;
  }
  const [store] = await db
    .select()
    .from(stores)
    .where(code ? eq(stores.code, String(code).toUpperCase()) : eq(stores.ownerEmail, String(ownerEmail).toLowerCase()));
  if (!store) {
    res.status(404).json({ error: "Loja não encontrada" });
    return;
  }
  const [existingMember] = await db
    .select()
    .from(storeMembers)
    .where(and(eq(storeMembers.storeId, store.id), eq(storeMembers.userId, userId)));
  if (existingMember) {
    res.status(409).json({ error: "Você já é membro desta loja" });
    return;
  }
  const [existingReq] = await db
    .select()
    .from(storeJoinRequests)
    .where(and(eq(storeJoinRequests.storeId, store.id), eq(storeJoinRequests.userId, userId), eq(storeJoinRequests.status, "pending")));
  if (existingReq) {
    res.json({ id: existingReq.id, storeId: store.id, userId, status: "pending", createdAt: existingReq.createdAt.toISOString() });
    return;
  }
  const [request] = await db
    .insert(storeJoinRequests)
    .values({ storeId: store.id, userId, status: "pending" })
    .returning();
  res.json({
    id: request.id,
    storeId: store.id,
    userId,
    storeName: store.name,
    status: "pending",
    createdAt: request.createdAt.toISOString(),
  });
});

router.put("/stores/current", requireStore("admin"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const allowed = ["name", "logoUrl", "address", "phone", "whatsapp", "instagram", "hours", "primaryColor", "plan"] as const;
  const updates: Record<string, unknown> = {};
  for (const k of allowed) if (k in (req.body ?? {})) updates[k] = req.body[k];
  if (Object.keys(updates).length === 0) {
    const [s] = await db.select().from(stores).where(eq(stores.id, storeId));
    res.json({ ...s, createdAt: s.createdAt.toISOString() });
    return;
  }
  const [store] = await db.update(stores).set(updates).where(eq(stores.id, storeId)).returning();
  await logAudit({ storeId, userId: req.userId!, action: "update", entity: "store", entityId: storeId, screen: "settings", ip: req.ip ?? null, details: updates });
  res.json({ ...store, createdAt: store.createdAt.toISOString() });
});

router.get("/stores/current/join-requests", requireStore("admin"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const rows = await db
    .select()
    .from(storeJoinRequests)
    .where(and(eq(storeJoinRequests.storeId, storeId), eq(storeJoinRequests.status, "pending")))
    .orderBy(desc(storeJoinRequests.createdAt));
  res.json(
    rows.map((r) => ({
      id: r.id,
      storeId: r.storeId,
      userId: r.userId,
      userEmail: null,
      userName: null,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

router.post("/stores/current/join-requests/:requestId", requireStore("admin"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const requestId = req.params.requestId as string;
  const { action, role } = req.body ?? {};
  const [reqRow] = await db
    .select()
    .from(storeJoinRequests)
    .where(and(eq(storeJoinRequests.id, requestId), eq(storeJoinRequests.storeId, storeId)));
  if (!reqRow) {
    res.status(404).json({ error: "Solicitação não encontrada" });
    return;
  }
  if (action === "approve") {
    await db
      .insert(storeMembers)
      .values({ storeId, userId: reqRow.userId, role: role ?? "seller", status: "active" })
      .onConflictDoNothing();
    await db.update(storeJoinRequests).set({ status: "approved" }).where(eq(storeJoinRequests.id, requestId));
  } else {
    await db.update(storeJoinRequests).set({ status: "rejected" }).where(eq(storeJoinRequests.id, requestId));
  }
  await logAudit({ storeId, userId: req.userId!, action: `join_request_${action}`, entity: "join_request", entityId: requestId, screen: "team", ip: req.ip ?? null });
  res.json({ success: true });
});

export default router;
