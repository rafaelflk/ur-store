import { Router, type IRouter, type Request, type Response } from "express";
import { db, storeMembers } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import { logAudit, requireStore } from "../lib/storeContext";

const router: IRouter = Router();

router.get("/members", requireStore("admin", "manager"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const rows = await db
    .select()
    .from(storeMembers)
    .where(eq(storeMembers.storeId, storeId))
    .orderBy(desc(storeMembers.createdAt));
  res.json(
    rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      email: null,
      firstName: null,
      lastName: null,
      profileImageUrl: null,
      role: r.role,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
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
  await logAudit({ storeId, userId: req.userId!, action: "update", entity: "member", entityId: memberId, screen: "team", ip: req.ip ?? null, details: updates });
  res.json({
    id: m.id,
    userId: m.userId,
    email: null,
    firstName: null,
    lastName: null,
    profileImageUrl: null,
    role: m.role,
    status: m.status,
    createdAt: m.createdAt.toISOString(),
  });
});

router.delete("/members/:memberId", requireStore("admin"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const memberId = req.params.memberId as string;
  await db.delete(storeMembers).where(and(eq(storeMembers.id, memberId), eq(storeMembers.storeId, storeId)));
  await logAudit({ storeId, userId: req.userId!, action: "delete", entity: "member", entityId: memberId, screen: "team", ip: req.ip ?? null });
  res.status(204).end();
});

export default router;
