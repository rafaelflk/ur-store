import { Router, type IRouter, type Request, type Response } from "express";
import { db, auditLogs } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { requireStore } from "../lib/storeContext";

const router: IRouter = Router();

router.get("/logs", requireStore("admin"), async (req: Request, res: Response) => {
  const storeId = req.activeStoreId!;
  const limit = Math.min(500, Math.max(1, Number(req.query.limit ?? 200)));
  const rows = await db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.storeId, storeId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
  res.json(
    rows.map((r) => ({
      id: r.id,
      userId: r.userId ?? "",
      userName: null,
      action: r.action,
      entity: r.entity,
      entityId: r.entityId,
      screen: r.screen,
      ip: r.ip,
      details: r.details ? JSON.stringify(r.details) : null,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

export default router;
