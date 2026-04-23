import { Router, type IRouter, type Request, type Response } from "express";
import { db, storeMembers, usersTable } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import { logAudit, requireStore } from "../lib/storeContext";

const router: IRouter = Router();

router.get("/members", requireStore("admin", "manager"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const rows = await db
    .select({ m: storeMembers, u: usersTable })
    .from(storeMembers)
    .innerJoin(usersTable, eq(usersTable.id, storeMembers.userId))
    .where(eq(storeMembers.storeId, storeId))
    .orderBy(desc(storeMembers.createdAt));
  res.json(
    rows.map((r) => ({
      id: r.m.id,
      userId: r.m.userId,
      email: r.u.email ?? null,
      firstName: r.u.firstName ?? null,
      lastName: r.u.lastName ?? null,
      profileImageUrl: r.u.profileImageUrl ?? null,
      role: r.m.role,
      status: r.m.status,
      createdAt: r.m.createdAt.toISOString(),
    })),
  );
});

router.put("/members/:memberId", requireStore("admin"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const memberId = req.params.memberId as string;
  const { role, status } = req.body ?? {};
  const updates: Record<string, unknown> = {};
  if (role) updates.role = role;
  if (status) updates.status = status;
  const [m] = await db
    .update(storeMembers)
    .set(updates)
    .where(and(eq(storeMembers.id, memberId), eq(storeMembers.storeId, storeId)))
    .returning();
  if (!m) {
    res.status(404).json({ error: "Membro não encontrado" });
    return;
  }
  await logAudit({ storeId, userId: req.user!.id, action: "update", entity: "member", entityId: memberId, screen: "team", ip: req.ip ?? null, details: updates });
  const [u] = await db.select().from(usersTable).where(eq(usersTable.id, m.userId));
  res.json({
    id: m.id,
    userId: m.userId,
    email: u?.email ?? null,
    firstName: u?.firstName ?? null,
    lastName: u?.lastName ?? null,
    profileImageUrl: u?.profileImageUrl ?? null,
    role: m.role,
    status: m.status,
    createdAt: m.createdAt.toISOString(),
  });
});

router.delete("/members/:memberId", requireStore("admin"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const memberId = req.params.memberId as string;
  await db.delete(storeMembers).where(and(eq(storeMembers.id, memberId), eq(storeMembers.storeId, storeId)));
  await logAudit({ storeId, userId: req.user!.id, action: "delete", entity: "member", entityId: memberId, screen: "team", ip: req.ip ?? null });
  res.status(204).end();
});

export default router;
