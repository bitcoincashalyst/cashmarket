import { Router } from "express";
import {
  db,
  marketsTable,
  positionsTable,
  activityTable,
  referralsTable,
  referralCodesTable,
  eq,
  desc,
  sql,
  and,
  count,
} from "@workspace/db";
import crypto from "node:crypto";
import {
  GetTrendingMarketsQueryParams,
  GetRecentActivityQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/stats/overview", async (_req: any, res: any): Promise<void> => {
  const [markets] = await db
    .select({
      totalMarkets: sql<number>`count(*)::int`,
      openMarkets: sql<number>`count(*) filter (where status = 'open')::int`,
      resolvedMarkets: sql<number>`count(*) filter (where status = 'resolved')::int`,
      totalVolumeSats: sql<number>`coalesce(sum(total_volume_sats), 0)::int`,
      largestMarketVolumeSats: sql<number>`coalesce(max(total_volume_sats), 0)::int`,
    })
    .from(marketsTable);

  const [positions] = await db
    .select({
      totalPositions: sql<number>`count(*)::int`,
      uniqueParticipants: sql<number>`count(distinct wallet_address)::int`,
    })
    .from(positionsTable);

  res.json({
    totalMarkets: markets?.totalMarkets ?? 0,
    openMarkets: markets?.openMarkets ?? 0,
    resolvedMarkets: markets?.resolvedMarkets ?? 0,
    totalVolumeSats: markets?.totalVolumeSats ?? 0,
    largestMarketVolumeSats: markets?.largestMarketVolumeSats ?? 0,
    totalPositions: positions?.totalPositions ?? 0,
    uniqueParticipants: positions?.uniqueParticipants ?? 0,
  });
});

router.get("/stats/trending", async (req: any, res: any): Promise<void> => {
  const parsed = GetTrendingMarketsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { limit = 5 } = parsed.data;

  const markets = await db
    .select()
    .from(marketsTable)
    .where(eq(marketsTable.status, "open"))
    .orderBy(desc(marketsTable.totalVolumeSats))
    .limit(limit ?? 5);

  res.json({
    markets: markets.map((m) => ({
      ...m,
      id: String(m.id),
      resolvedOutcome: m.resolvedOutcome ?? null,
      resolvedAt: m.resolvedAt?.toISOString() ?? null,
      contractAddress: m.contractAddress ?? null,
      expiresAt: m.expiresAt.toISOString(),
      createdAt: m.createdAt.toISOString(),
    })),
  });
});

router.get("/stats/activity", async (req: any, res: any): Promise<void> => {
  const parsed = GetRecentActivityQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { limit = 10 } = parsed.data;

  const events = await db
    .select()
    .from(activityTable)
    .orderBy(desc(activityTable.createdAt))
    .limit(limit ?? 10);

  res.json({
    events: events.map((e) => ({
      id: String(e.id),
      type: e.type,
      marketId: String(e.marketId),
      marketTitle: e.marketTitle,
      walletAddress: e.walletAddress ?? null,
      side: e.side ?? null,
      amountSats: e.amountSats ?? null,
      createdAt: e.createdAt.toISOString(),
    })),
  });
});

router.get("/stats/leaderboard", async (_req: any, res: any): Promise<void> => {
  const rows = await db
    .select({
      walletAddress: positionsTable.walletAddress,
      totalBetSats: sql<number>`coalesce(sum(${positionsTable.amountSats}), 0)::int`,
      totalPositions: sql<number>`count(${positionsTable.id})::int`,
      totalClaimedSats: sql<number>`coalesce(sum(${positionsTable.potentialPayoutSats}) filter (where ${positionsTable.status} = 'claimed'), 0)::int`,
      correctPositions: sql<number>`count(${positionsTable.id}) filter (
        where ${marketsTable.status} = 'resolved'
        and ${marketsTable.resolvedOutcome}::text = ${positionsTable.side}::text
      )::int`,
      resolvedPositions: sql<number>`count(${positionsTable.id}) filter (
        where ${marketsTable.status} = 'resolved'
      )::int`,
    })
    .from(positionsTable)
    .leftJoin(marketsTable, eq(positionsTable.marketId, marketsTable.id))
    .groupBy(positionsTable.walletAddress)
    .orderBy(desc(sql`sum(${positionsTable.amountSats})`))
    .limit(50);

  res.json({
    leaderboard: rows.map((r, i) => {
      const accuracy = r.resolvedPositions > 0
        ? Math.round((r.correctPositions / r.resolvedPositions) * 100)
        : null;
      return {
        rank: i + 1,
        walletAddress: r.walletAddress,
        totalBetSats: r.totalBetSats,
        totalPositions: r.totalPositions,
        correctPositions: r.correctPositions,
        resolvedPositions: r.resolvedPositions,
        totalClaimedSats: r.totalClaimedSats,
        accuracy,
        points: r.totalPositions * 100,
      };
    }),
  });
});

const BCH_ADDRESS_RE = /^(bchtest:|bitcoincash:)[a-z0-9]{42,}$/i;

router.get("/stats/referral/code", async (req: any, res: any): Promise<void> => {
  const address = typeof req.query["address"] === "string" ? req.query["address"] : null;
  if (!address) {
    res.status(400).json({ error: "address query param required" });
    return;
  }
  if (!BCH_ADDRESS_RE.test(address)) {
    res.status(400).json({ error: "Invalid BCH address format" });
    return;
  }

  const existing = await db
    .select()
    .from(referralCodesTable)
    .where(eq(referralCodesTable.walletAddress, address))
    .limit(1);

  if (existing.length > 0) {
    res.json({ code: existing[0].code });
    return;
  }

  const code = crypto.randomBytes(4).toString("hex").toUpperCase();
  await db
    .insert(referralCodesTable)
    .values({ code, walletAddress: address })
    .onConflictDoNothing();

  const [row] = await db
    .select()
    .from(referralCodesTable)
    .where(eq(referralCodesTable.walletAddress, address))
    .limit(1);

  res.json({ code: row?.code ?? code });
});

router.get("/stats/referral/:address", async (req: any, res: any): Promise<void> => {
  const { address } = req.params;
  if (!address) {
    res.status(400).json({ error: "Address required" });
    return;
  }

  const referrals = await db
    .select()
    .from(referralsTable)
    .where(eq(referralsTable.referrerAddress, address))
    .orderBy(desc(referralsTable.createdAt));

  const totalPointsFromReferrals = referrals.reduce((s, r) => s + r.pointsAwarded, 0);

  res.json({
    referralCount: referrals.length,
    totalPointsFromReferrals,
    referrals: referrals.map((r) => ({
      refereeAddress: r.refereeAddress,
      pointsAwarded: r.pointsAwarded,
      createdAt: r.createdAt.toISOString(),
    })),
  });
});

export default router;
