import { type Request, type Response, type NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { db, stores, storeMembers, userPreferences } from "@workspace/db";
import { and, eq } from "drizzle-orm";

export type Role = "admin" | "manager" | "seller" | "finance" | "stock";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      activeStoreId?: string;
      activeRole?: Role;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const auth = getAuth(req);
  const userId = (auth?.sessionClaims?.userId as string | undefined) || auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Não autenticado" });
    return;
  }
  req.userId = userId;
  next();
}

export async function getActiveStoreFor(userId: string) {
  const [pref] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId));
  if (!pref?.activeStoreId) return null;
  const [membership] = await db
    .select({ role: storeMembers.role, status: storeMembers.status, storeId: storeMembers.storeId })
    .from(storeMembers)
    .where(and(eq(storeMembers.userId, userId), eq(storeMembers.storeId, pref.activeStoreId)));
  if (!membership || membership.status !== "active") return null;
  const [store] = await db.select().from(stores).where(eq(stores.id, pref.activeStoreId));
  if (!store) return null;
  return { store, role: membership.role as Role };
}

export function requireStore(...allowed: Role[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const auth = getAuth(req);
    const userId = (auth?.sessionClaims?.userId as string | undefined) || auth?.userId;
    if (!userId) {
      res.status(401).json({ error: "Não autenticado" });
      return;
    }
    req.userId = userId;
    const ctx = await getActiveStoreFor(userId);
    if (!ctx) {
      res.status(403).json({ error: "Nenhuma loja ativa" });
      return;
    }
    if (allowed.length > 0 && !allowed.includes(ctx.role)) {
      res.status(403).json({ error: "Permissão insuficiente" });
      return;
    }
    req.activeStoreId = ctx.store.id;
    req.activeRole = ctx.role;
    next();
  };
}

export async function logAudit(params: {
  storeId: string;
  userId: string;
  action: string;
  entity: string;
  entityId?: string | null;
  screen?: string | null;
  ip?: string | null;
  details?: unknown;
}) {
  const { auditLogs } = await import("@workspace/db");
  await db.insert(auditLogs).values({
    storeId: params.storeId,
    userId: params.userId,
    action: params.action,
    entity: params.entity,
    entityId: params.entityId ?? null,
    screen: params.screen ?? null,
    ip: params.ip ?? null,
    details: params.details ?? null,
  });
}

export function genStoreCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 7; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return s;
}
