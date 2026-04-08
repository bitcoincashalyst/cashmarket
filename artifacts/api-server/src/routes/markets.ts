import { Router } from "express";
import { db, marketsTable, positionsTable, activityTable, eq, desc, sql, and, marketStatusEnum } from "@workspace/db";
import { logger } from "../lib/logger.js";
import { notifyNewMarket, notifyMarketResolved } from "../lib/notifications.js";
import {
  CreateMarketBody,
  ListMarketsQueryParams,
  GetMarketParams,
  ResolveMarketBody,
  ResolveMarketParams,
  GetMarketPositionsParams,
} from "@workspace/api-zod";
import { requireAdmin, writeLimiter } from "../lib/middleware.js";
import { generateMarketAddress } from "../lib/market-address.js";
import { executeMarketPayout, executeMarketRefund } from "../lib/cashscript.js";

const router = Router();

router.get("/markets", async (req: any, res: any): Promise<void> => {
  const parsed = ListMarketsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { status, category, limit = 20, offset = 0 } = parsed.data;

  let query = db.select().from(marketsTable).$dynamic();

  const conditions: any[] = [];
  if (status) {
    conditions.push(eq(marketsTable.status, status));
  }
  if (category) {
    conditions.push(eq(marketsTable.category, category));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const markets = await query
    .orderBy(desc(marketsTable.createdAt))
    .limit(limit ?? 20)
    .offset(offset ?? 0);

  // Count with the same filters as the main query
  let countQuery = db.select({ count: sql<number>`count(*)::int` }).from(marketsTable).$dynamic();
  if (conditions.length > 0) {
    countQuery = countQuery.where(and(...conditions));
  }
  const countResult = await countQuery;

  res.json({ markets: markets.map(serializeMarket), total: countResult[0]?.count ?? 0 });
});

// ── Admin-only: create market ────────────────────────────────────────────────
router.post("/markets", writeLimiter, requireAdmin, async (req: any, res: any): Promise<void> => {
  const parsed = CreateMarketBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { expiresAt, initialYesSats, initialNoSats, initialYesOdds, pricePerShareSats, ...rest } = parsed.data;

  // Step 1: Insert the market to get its auto-generated ID
  const [draft] = await db
    .insert(marketsTable)
    .values({
      ...rest,
      expiresAt: new Date(expiresAt),
      yesPoolSats: initialYesSats ?? 0,
      noPoolSats: initialNoSats ?? 0,
      totalVolumeSats: (initialYesSats ?? 0) + (initialNoSats ?? 0),
      pricePerShareSats: pricePerShareSats ?? 100_000,
      initialYesOdds: initialYesOdds ?? 50,
      yesOddsSnapshot: initialYesOdds ?? 50,
    })
    .returning();

  // Step 2: Derive the unique BCH address for this market using its ID.
  // address = P2PKH( secp256k1_pubkey( SHA256(ADMIN_SECRET || marketId) ) )
  // The admin can always re-derive the private key using ADMIN_SECRET + marketId.
  const contractAddress = generateMarketAddress(draft.id);

  // Step 3: Update the record with the real per-market address
  const [market] = await db
    .update(marketsTable)
    .set({ contractAddress })
    .where(eq(marketsTable.id, draft.id))
    .returning();

  await db.insert(activityTable).values({
    type: "market_created",
    marketId: market.id,
    marketTitle: market.title,
    walletAddress: market.creatorAddress,
  });

  notifyNewMarket(market.id, market.title, market.category).catch((err) =>
    logger.warn({ err }, "failed to send new-market notifications"),
  );

  res.status(201).json(serializeMarket(market));
});

router.get("/markets/:id", async (req: any, res: any): Promise<void> => {
  const params = GetMarketParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [market] = await db
    .select()
    .from(marketsTable)
    .where(eq(marketsTable.id, Number(params.data.id)));

  if (!market) {
    res.status(404).json({ error: "Market not found" });
    return;
  }

  res.json(serializeMarket(market));
});

// ── Admin-only: resolve market + execute on-chain payout ─────────────────────
router.post("/markets/:id/resolve", writeLimiter, requireAdmin, async (req: any, res: any): Promise<void> => {
  const params = ResolveMarketParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = ResolveMarketBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(marketsTable)
    .where(eq(marketsTable.id, Number(params.data.id)));

  if (!existing) {
    res.status(404).json({ error: "Market not found" });
    return;
  }

  if (existing.status === "resolved") {
    res.status(400).json({ error: "Market is already resolved" });
    return;
  }

  const outcome = body.data.outcome as "yes" | "no";
  const marketId = Number(params.data.id);

  // Fetch all confirmed positions for this market
  const positions = await db
    .select()
    .from(positionsTable)
    .where(
      sql`${positionsTable.marketId} = ${marketId} AND ${positionsTable.status} = 'confirmed'`
    );

  // Step 1: Mark resolved in DB immediately so the state is consistent
  const [market] = await db
    .update(marketsTable)
    .set({
      status: "resolved",
      resolvedOutcome: outcome,
      resolvedAt: new Date(),
    })
    .where(eq(marketsTable.id, marketId))
    .returning();

  await db.insert(activityTable).values({
    type: "market_resolved",
    marketId: market.id,
    marketTitle: market.title,
    walletAddress: body.data.resolverAddress,
  });

  const outcomeLabel = outcome === "yes" ? existing.outcomeYes : existing.outcomeNo;
  notifyMarketResolved(
    market.id,
    market.title,
    outcome,
    outcomeLabel,
    positions.map((p: any) => ({
      walletAddress: p.walletAddress,
      side: p.side,
      amountSats: p.amountSats,
      shares: p.shares,
    })),
  ).catch((err) => logger.warn({ err }, "failed to send resolution notifications"));

  // Step 2: Execute on-chain payout if there are confirmed positions
  let payoutResult: { txHash: string; payoutCount: number; feeSats: number } | null = null;
  let payoutError: string | null = null;

  if (positions.length > 0) {
    try {
      payoutResult = await executeMarketPayout({
        marketId,
        resolvedOutcome: outcome,
        expiresAt: existing.expiresAt,
        adminFeeAddress: existing.contractAddress!, // market's own P2PKH admin address
        positions: positions.map((p: any) => ({
          id: p.id,
          side: p.side as "yes" | "no",
          amountSats: p.amountSats,
          shares: p.shares,
          walletAddress: p.walletAddress,
        })),
      });

      // Store the payout txHash in the market record
      await db
        .update(marketsTable)
        .set({ payoutTxHash: payoutResult.txHash })
        .where(eq(marketsTable.id, marketId));

      market.payoutTxHash = payoutResult.txHash;
    } catch (err) {
      // Payout failed but market is already resolved in DB.
      // Log the error and include it in the response so admin can retry manually.
      payoutError = err instanceof Error ? err.message : String(err);
      logger.error({ marketId, err }, "on-chain payout failed during resolve");
    }
  }

  const response = {
    ...serializeMarket(market),
    payout: payoutResult
      ? {
          txHash: payoutResult.txHash,
          payoutCount: payoutResult.payoutCount,
          feeSats: payoutResult.feeSats,
        }
      : null,
    payoutError: payoutError ?? undefined,
  };

  res.json(response);
});

// ── Admin-only: retry failed payout ─────────────────────────────────────────
// Called when a market is already resolved in the DB (resolvedOutcome set)
// but the on-chain payout broadcast failed. Re-runs executeMarketPayout with
// the same outcome and confirmed positions. Guards prevent double-execution.
router.post("/markets/:id/payout/retry", writeLimiter, requireAdmin, async (req: any, res: any): Promise<void> => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid market id" });
    return;
  }

  const [market] = await db
    .select()
    .from(marketsTable)
    .where(eq(marketsTable.id, id));

  if (!market) {
    res.status(404).json({ error: "Market not found" });
    return;
  }

  if (market.status !== "resolved") {
    res.status(400).json({ error: "Market is not resolved — resolve it before retrying payout" });
    return;
  }

  if (market.payoutTxHash) {
    res.status(400).json({ error: "Payout already completed", txHash: market.payoutTxHash });
    return;
  }

  if (!market.resolvedOutcome) {
    res.status(400).json({ error: "Market has no resolved outcome on record" });
    return;
  }

  const positions = await db
    .select()
    .from(positionsTable)
    .where(
      sql`${positionsTable.marketId} = ${id} AND ${positionsTable.status} = 'confirmed'`
    );

  if (positions.length === 0) {
    res.status(400).json({ error: "No confirmed positions to pay out" });
    return;
  }

  try {
    const payoutResult = await executeMarketPayout({
      marketId: id,
      resolvedOutcome: market.resolvedOutcome as "yes" | "no",
      expiresAt: market.expiresAt,
      adminFeeAddress: market.contractAddress!,
      positions: positions.map((p: any) => ({
        id: p.id,
        side: p.side as "yes" | "no",
        amountSats: p.amountSats,
        shares: p.shares,
        walletAddress: p.walletAddress,
      })),
    });

    await db
      .update(marketsTable)
      .set({ payoutTxHash: payoutResult.txHash })
      .where(eq(marketsTable.id, id));

    logger.info({ marketId: id, txHash: payoutResult.txHash, payoutCount: payoutResult.payoutCount }, "payout retry succeeded");

    res.json({
      txHash: payoutResult.txHash,
      payoutCount: payoutResult.payoutCount,
      feeSats: payoutResult.feeSats,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error({ marketId: id, err }, "payout retry failed");
    res.status(502).json({ error: message });
  }
});

// ── Admin-only: cancel market + refund all bettors ───────────────────────────
router.post("/markets/:id/cancel", writeLimiter, requireAdmin, async (req: any, res: any): Promise<void> => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid market id" });
    return;
  }

  const [existing] = await db
    .select()
    .from(marketsTable)
    .where(eq(marketsTable.id, id));

  if (!existing) {
    res.status(404).json({ error: "Market not found" });
    return;
  }

  if (existing.status !== "open") {
    res.status(400).json({ error: `Market is already ${existing.status} — cannot cancel` });
    return;
  }

  // Mark cancelled in DB
  const [market] = await db
    .update(marketsTable)
    .set({ status: "cancelled", resolvedAt: new Date() })
    .where(eq(marketsTable.id, id))
    .returning();

  // Fetch confirmed positions to refund
  const positions = await db
    .select()
    .from(positionsTable)
    .where(sql`${positionsTable.marketId} = ${id} AND ${positionsTable.status} = 'confirmed'`);

  let refundResult: { txHash: string; refundCount: number } | null = null;
  let refundError: string | null = null;

  if (positions.length > 0) {
    try {
      refundResult = await executeMarketRefund({
        marketId: id,
        expiresAt: existing.expiresAt,
        positions: positions.map((p: any) => ({
          id: p.id,
          side: p.side as "yes" | "no",
          amountSats: p.amountSats,
          shares: p.shares,
          walletAddress: p.walletAddress,
        })),
      });

      // Reuse payoutTxHash to store the refund tx
      await db
        .update(marketsTable)
        .set({ payoutTxHash: refundResult.txHash })
        .where(eq(marketsTable.id, id));

      market.payoutTxHash = refundResult.txHash;
    } catch (err) {
      refundError = err instanceof Error ? err.message : String(err);
      logger.error({ marketId: id, err }, "on-chain refund failed during cancel");
    }
  }

  res.json({
    ...serializeMarket(market),
    refund: refundResult
      ? { txHash: refundResult.txHash, refundCount: refundResult.refundCount }
      : null,
    refundError: refundError ?? undefined,
  });
});

router.get("/markets/:id/history", async (req: any, res: any): Promise<void> => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid market id" });
    return;
  }

  const market = await db.query.marketsTable.findFirst({
    where: eq(marketsTable.id, id),
  });
  if (!market) {
    res.status(404).json({ error: "Market not found" });
    return;
  }

  // All confirmed positions, oldest first — these are the real bets
  const rows = await db
    .select({
      side: positionsTable.side,
      amountSats: positionsTable.amountSats,
      createdAt: positionsTable.createdAt,
    })
    .from(positionsTable)
    .where(
      sql`${positionsTable.marketId} = ${id} AND ${positionsTable.status} = 'confirmed'`
    )
    .orderBy(positionsTable.createdAt);

  // Build time series: start from market creation at 50/50, then add each bet
  let yesPool = 0;
  let noPool = 0;

  const points: { t: string; yesOdds: number }[] = [
    { t: market.createdAt.toISOString(), yesOdds: 50 },
  ];

  for (const row of rows) {
    if (row.side === "yes") yesPool += row.amountSats;
    else noPool += row.amountSats;
    const total = yesPool + noPool;
    const yesOdds = total > 0 ? Math.round((yesPool / total) * 100) : 50;
    points.push({ t: row.createdAt.toISOString(), yesOdds });
  }

  res.json({ points });
});

router.get("/markets/:id/positions", async (req: any, res: any): Promise<void> => {
  const params = GetMarketPositionsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const positions = await db
    .select()
    .from(positionsTable)
    .where(eq(positionsTable.marketId, Number(params.data.id)))
    .orderBy(desc(positionsTable.createdAt));

  res.json({ positions: positions.map(serializePosition) });
});

function serializeMarket(m: typeof marketsTable.$inferSelect) {
  const total = m.yesPoolSats + m.noPoolSats;
  const currentYesOdds = total > 0 ? Math.round((m.yesPoolSats / total) * 100) : 50;
  const yesOddsChange = currentYesOdds - m.yesOddsSnapshot;
  return {
    ...m,
    id: String(m.id),
    resolvedOutcome: m.resolvedOutcome ?? null,
    resolvedAt: m.resolvedAt?.toISOString() ?? null,
    contractAddress: m.contractAddress ?? null,
    payoutTxHash: m.payoutTxHash ?? null,
    expiresAt: m.expiresAt.toISOString(),
    createdAt: m.createdAt.toISOString(),
    snapshotUpdatedAt: m.snapshotUpdatedAt.toISOString(),
    yesOddsChange,
  };
}

function serializePosition(p: typeof positionsTable.$inferSelect) {
  return {
    ...p,
    id: String(p.id),
    marketId: String(p.marketId),
    txHash: p.txHash ?? null,
    createdAt: p.createdAt.toISOString(),
    market: null,
  };
}

export default router;
