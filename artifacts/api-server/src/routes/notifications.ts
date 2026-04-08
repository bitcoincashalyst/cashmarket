import { Router } from "express";
import { z } from "zod";
import {
  db,
  notificationsTable,
  notificationPreferencesTable,
  eq,
  and,
  inArray,
  desc,
} from "@workspace/db";
import { getOrCreatePreferences } from "../lib/notifications.js";
import { readLimiter, writeLimiter } from "../lib/middleware.js";

const router = Router();

// ── GET /notifications ──────────────────────────────────────────────────────
router.get("/notifications", readLimiter, async (req: any, res: any): Promise<void> => {
  const wallet = z.string().min(1).safeParse(req.query.wallet);
  if (!wallet.success) {
    res.status(400).json({ error: "wallet query param is required" });
    return;
  }

  const notifications = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.walletAddress, wallet.data))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(50);

  const unreadCount = notifications.filter((n) => !n.read).length;

  res.json({
    notifications: notifications.map((n) => ({
      id: n.id,
      walletAddress: n.walletAddress,
      type: n.type,
      title: n.title,
      message: n.message,
      read: n.read,
      marketId: n.marketId ?? null,
      createdAt: n.createdAt.toISOString(),
    })),
    unreadCount,
  });
});

// ── POST /notifications/read ────────────────────────────────────────────────
router.post("/notifications/read", writeLimiter, async (req: any, res: any): Promise<void> => {
  const body = z
    .object({
      wallet: z.string().min(1),
      ids: z.array(z.number().int()),
    })
    .safeParse(req.body);

  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  if (body.data.ids.length === 0) {
    res.json({ ok: true });
    return;
  }

  await db
    .update(notificationsTable)
    .set({ read: true })
    .where(
      and(
        eq(notificationsTable.walletAddress, body.data.wallet),
        inArray(notificationsTable.id, body.data.ids),
      ),
    );

  res.json({ ok: true });
});

// ── POST /notifications/read-all ────────────────────────────────────────────
router.post("/notifications/read-all", writeLimiter, async (req: any, res: any): Promise<void> => {
  const body = z.object({ wallet: z.string().min(1) }).safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  await db
    .update(notificationsTable)
    .set({ read: true })
    .where(eq(notificationsTable.walletAddress, body.data.wallet));

  res.json({ ok: true });
});

// ── GET /notifications/preferences ──────────────────────────────────────────
router.get(
  "/notifications/preferences",
  readLimiter,
  async (req: any, res: any): Promise<void> => {
    const wallet = z.string().min(1).safeParse(req.query.wallet);
    if (!wallet.success) {
      res.status(400).json({ error: "wallet query param is required" });
      return;
    }

    const prefs = await getOrCreatePreferences(wallet.data);

    res.json({
      walletAddress: prefs.walletAddress,
      newMarkets: prefs.newMarkets,
      resolvedMarkets: prefs.resolvedMarkets,
      wonMarkets: prefs.wonMarkets,
    });
  },
);

// ── PUT /notifications/preferences ──────────────────────────────────────────
router.put("/notifications/preferences", writeLimiter, async (req: any, res: any): Promise<void> => {
  const body = z
    .object({
      wallet: z.string().min(1),
      newMarkets: z.boolean().optional(),
      resolvedMarkets: z.boolean().optional(),
      wonMarkets: z.boolean().optional(),
    })
    .safeParse(req.body);

  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const { wallet, newMarkets, resolvedMarkets, wonMarkets } = body.data;

  await db
    .insert(notificationPreferencesTable)
    .values({
      walletAddress: wallet,
      newMarkets: newMarkets ?? true,
      resolvedMarkets: resolvedMarkets ?? true,
      wonMarkets: wonMarkets ?? true,
    })
    .onConflictDoUpdate({
      target: notificationPreferencesTable.walletAddress,
      set: {
        ...(newMarkets !== undefined && { newMarkets }),
        ...(resolvedMarkets !== undefined && { resolvedMarkets }),
        ...(wonMarkets !== undefined && { wonMarkets }),
        updatedAt: new Date(),
      },
    });

  const prefs = await getOrCreatePreferences(wallet);

  res.json({
    walletAddress: prefs.walletAddress,
    newMarkets: prefs.newMarkets,
    resolvedMarkets: prefs.resolvedMarkets,
    wonMarkets: prefs.wonMarkets,
  });
});

export default router;
