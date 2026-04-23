import { Router, type IRouter, type Request, type Response } from "express";
import { db, auditLogs, usersTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { requireStore } from "../lib/storeContext";

const router: IRouter = Router();

router.get("/logs", requireStore("admin"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const limit = Math.min(500, Math.max(1, Number(req.query.limit ?? 200)));
  const rows = await db
    .select({ a: auditLogs, u: usersTable })
    .from(auditLogs)
    .leftJoin(usersTable, eq(usersTable.id, auditLogs.userId))
    .where(eq(auditLogs.storeId, storeId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
  res.json(
    rows.map((r) => ({
      id: r.a.id,
      userId: r.a.userId ?? "",
      userName: r.u ? `${r.u.firstName ?? ""} ${r.u.lastName ?? ""}`.trim() || r.u.email : null,
      action: r.a.action,
      entity: r.a.entity,
      entityId: r.a.entityId,
      screen: r.a.screen,
      ip: r.a.ip,
      details: r.a.details ? JSON.stringify(r.a.details) : null,
      createdAt: r.a.createdAt.toISOString(),
    })),
  );
});

export default router;
