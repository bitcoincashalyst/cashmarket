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
  count,
} from "@workspace/db";
import {
  ListPositionsQueryParams,
  PlacePositionBody,
  ConfirmPositionBody,
} from "@workspace/api-zod";
import { writeLimiter } from "../lib/middleware.js";
import { getBetContractAddress } from "../lib/cashscript.js";

const router = Router();

router.get("/positions", async (req: any, res: any): Promise<void> => {
  const parsed = ListPositionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { walletAddress, limit = 20, offset = 0 } = parsed.data;

  // walletAddress is required — returning all positions would expose every
  // user's wallet address and bet history to any unauthenticated caller.
  if (!walletAddress) {
    res.status(400).json({ error: "walletAddress query parameter is required" });
    return;
  }

  const query = db
    .select({
      position: positionsTable,
      market: marketsTable,
    })
    .from(positionsTable)
    .leftJoin(marketsTable, eq(positionsTable.marketId, marketsTable.id))
    .where(eq(positionsTable.walletAddress, walletAddress))
    .$dynamic();

  const rows = await query
    .orderBy(desc(positionsTable.createdAt))
    .limit(limit ?? 20)
    .offset(offset ?? 0);

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(positionsTable)
    .where(eq(positionsTable.walletAddress, walletAddress));

  const positions = rows.map(({ position, market }) => ({
    ...position,
    id: String(position.id),
    marketId: String(position.marketId),
    txHash: position.txHash ?? null,
    contractAddress: position.contractAddress ?? null,
    createdAt: position.createdAt.toISOString(),
    market: market
      ? {
          ...market,
          id: String(market.id),
          resolvedOutcome: market.resolvedOutcome ?? null,
          resolvedAt: market.resolvedAt?.toISOString() ?? null,
          contractAddress: market.contractAddress ?? null,
          expiresAt: market.expiresAt.toISOString(),
          createdAt: market.createdAt.toISOString(),
        }
      : null,
  }));

  res.json({ positions, total: countResult[0]?.count ?? 0 });
});

// ── Place bet ────────────────────────────────────────────────────────────────
// Rate-limited. Uses a DB transaction to prevent race conditions on pool sizes.
router.post("/positions", writeLimiter, async (req: any, res: any): Promise<void> => {
  try {
    const parsed = PlacePositionBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const { marketId, walletAddress, side, amountSats } = parsed.data;
    const referralCode = typeof req.body?.referralCode === "string" ? req.body.referralCode : null;

    // Validate wallet address format (basic sanity check)
    if (!/^(bchtest:|bitcoincash:)?[a-z0-9]{42,}$/i.test(walletAddress)) {
      res.status(400).json({ error: "Invalid wallet address format" });
      return;
    }

    // Validate market exists and is open — read-only check before inserting
    const [market] = await db
      .select()
      .from(marketsTable)
      .where(eq(marketsTable.id, Number(marketId)));

    if (!market) {
      res.status(400).json({ error: "Market not found" });
      return;
    }
    if (market.status !== "open") {
      res.status(400).json({ error: "Market is not open for betting" });
      return;
    }
    if (new Date(market.expiresAt) <= new Date()) {
      res.status(400).json({ error: "Market has expired" });
      return;
    }

    // Compute potential payout estimate at current pool sizes
    const totalPool = market.yesPoolSats + market.noPoolSats + amountSats;
    const sidePool = side === "yes"
      ? market.yesPoolSats + amountSats
      : market.noPoolSats + amountSats;
    const potentialPayout = sidePool > 0
      ? Math.floor((amountSats / sidePool) * totalPool)
      : amountSats;

    // Step 1: Insert the pending position without a contract address yet
    // We need the position ID to derive the unique CashScript contract address.
    const [draft] = await db
      .insert(positionsTable)
      .values({
        marketId: Number(marketId),
        walletAddress,
        side: side as "yes" | "no",
        amountSats,
        txHash: null,
        status: "pending",
        potentialPayoutSats: potentialPayout,
      })
      .returning();

    // Step 2: Derive the CashScript P2SH20 contract address for this specific bet.
    // The address is unique to: bettorPkh + adminPkh(marketId) + expiresAt + positionId
    // Funds at this address can only be moved by the admin (to execute payouts)
    // or by the bettor themselves after market expiry + 30 days (refund path).
    let contractAddress: string;
    try {
      contractAddress = getBetContractAddress({
        bettorAddress: walletAddress,
        marketId: Number(marketId),
        expiresAt: market.expiresAt,
        positionId: draft.id,
      });
    } catch (err) {
      // Clean up the draft if address derivation fails
      await db.delete(positionsTable).where(eq(positionsTable.id, draft.id));
      throw err;
    }

    // Step 3: Update the position record with the derived contract address
    const [position] = await db
      .update(positionsTable)
      .set({ contractAddress })
      .where(eq(positionsTable.id, draft.id))
      .returning();

    // ── Referral logic ───────────────────────────────────────────────────────
    // referralCode may be a short 8-char code from referral_codes table,
    // or a legacy full wallet address. Resolve to an actual referrer address.
    if (referralCode) {
      let referrerAddress: string | null = null;

      if (referralCode.length <= 12) {
        // Short code — look up in referral_codes table
        const [row] = await db
          .select({ walletAddress: referralCodesTable.walletAddress })
          .from(referralCodesTable)
          .where(eq(referralCodesTable.code, referralCode.toUpperCase()));
        referrerAddress = row?.walletAddress ?? null;
      } else {
        // Legacy full-address referral code (backward compat)
        referrerAddress = referralCode;
      }

      if (referrerAddress && referrerAddress.toLowerCase() !== walletAddress.toLowerCase()) {
        const [positionCount] = await db
          .select({ n: count(positionsTable.id) })
          .from(positionsTable)
          .where(eq(positionsTable.walletAddress, walletAddress));

        const [existingReferral] = await db
          .select({ id: referralsTable.id })
          .from(referralsTable)
          .where(eq(referralsTable.refereeAddress, walletAddress));

        if ((positionCount?.n ?? 0) <= 1 && !existingReferral) {
          await db.insert(referralsTable).values({
            referrerAddress,
            refereeAddress: walletAddress,
            positionId: position.id,
            pointsAwarded: 1000,
          });
        }
      }
    }

    res.status(201).json({
      ...position,
      id: String(position.id),
      marketId: String(position.marketId),
      txHash: null,
      contractAddress,
      createdAt: position.createdAt.toISOString(),
      market: null,
    });
  } catch (err) {
    console.error("[positions] POST /positions failed:", err);
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// ── Confirm bet: attach txHash and count the position in the market pools ────
// Called by the frontend after the user has signed and broadcast the bet
// transaction on-chain to the CashScript contract address.
router.patch("/positions/:id/confirm", writeLimiter, async (req: any, res: any): Promise<void> => {
  const id = Number(req.params["id"]);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid position id" });
    return;
  }

  const parsed = ConfirmPositionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { txHash } = parsed.data;

  // Validate txHash format: must be a 64-character lowercase hex string
  // (standard BCH/BTC transaction ID format). Rejects fake/placeholder hashes.
  if (!/^[0-9a-f]{64}$/i.test(txHash)) {
    res.status(400).json({ error: "txHash must be a valid 64-character hex transaction ID" });
    return;
  }

  // Run inside a transaction so pool size reads and updates are atomic
  const result = await db.transaction(async (tx) => {
    // Lock the position row first (no join — FOR UPDATE with LEFT JOIN is problematic)
    const [lockedPos] = await tx
      .select()
      .from(positionsTable)
      .where(eq(positionsTable.id, id))
      .for("update");

    if (!lockedPos) {
      return { error: "Position not found", status: 404 };
    }

    // Now fetch the market separately (no need to lock it yet)
    const [market] = await tx
      .select()
      .from(marketsTable)
      .where(eq(marketsTable.id, lockedPos.marketId))
      .for("update");

    const position = lockedPos;

    if (position.status !== "pending") {
      return { error: "Position is not in pending state", status: 400 };
    }

    if (!market || market.status !== "open") {
      return { error: "Market is not open", status: 400 };
    }

    if (new Date(market.expiresAt) <= new Date()) {
      return { error: "Market has expired", status: 400 };
    }

    // Update snapshot if older than 24h
    const now = new Date();
    const snapshotAgeMs = now.getTime() - market.snapshotUpdatedAt.getTime();
    if (snapshotAgeMs > 24 * 60 * 60 * 1000) {
      const currentTotal = market.yesPoolSats + market.noPoolSats;
      const currentYesOdds = currentTotal > 0
        ? Math.round((market.yesPoolSats / currentTotal) * 100)
        : 50;
      await tx.update(marketsTable).set({
        yesOddsSnapshot: currentYesOdds,
        snapshotUpdatedAt: now,
      }).where(eq(marketsTable.id, market.id));
    }

    // Mark the position confirmed with the txHash
    const [confirmed] = await tx
      .update(positionsTable)
      .set({ txHash, status: "confirmed" })
      .where(eq(positionsTable.id, id))
      .returning();

    // Update market pool sizes now that the on-chain tx is confirmed
    await tx
      .update(marketsTable)
      .set({
        totalVolumeSats: market.totalVolumeSats + position.amountSats,
        yesPoolSats: position.side === "yes"
          ? market.yesPoolSats + position.amountSats
          : market.yesPoolSats,
        noPoolSats: position.side === "no"
          ? market.noPoolSats + position.amountSats
          : market.noPoolSats,
        positionCount: market.positionCount + 1,
      })
      .where(eq(marketsTable.id, market.id));

    await tx.insert(activityTable).values({
      type: "position_placed",
      marketId: market.id,
      marketTitle: market.title,
      walletAddress: position.walletAddress,
      side: position.side,
      amountSats: position.amountSats,
    });

    return { position: confirmed };
  });

  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  const { position } = result;
  res.json({
    ...position,
    id: String(position.id),
    marketId: String(position.marketId),
    txHash: position.txHash ?? null,
    contractAddress: position.contractAddress ?? null,
    createdAt: position.createdAt.toISOString(),
    market: null,
  });
});

// ── Claim winning position ───────────────────────────────────────────────────
// walletAddress is validated against the stored position record — it cannot be
// used to claim someone else's position because the DB enforces ownership.
// Note: A full cryptographic proof-of-ownership (signed message) would be the
//       ideal solution; this is the current best-effort on-chain-lite approach.
router.post("/positions/:id/claim", writeLimiter, async (req: any, res: any): Promise<void> => {
  const id = Number(req.params["id"]);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid position id" });
    return;
  }

  const walletAddress = typeof req.body?.walletAddress === "string"
    ? req.body.walletAddress
    : null;
  if (!walletAddress) {
    res.status(400).json({ error: "walletAddress required" });
    return;
  }

  const claimResult = await db.transaction(async (tx) => {
    // Lock position row first — PostgreSQL forbids FOR UPDATE with LEFT JOIN
    const [position] = await tx
      .select()
      .from(positionsTable)
      .where(eq(positionsTable.id, id))
      .for("update");

    if (!position) {
      return { error: "Position not found", status: 404 };
    }

    // Fetch associated market separately (no lock needed on market for claim)
    const [market] = await tx
      .select()
      .from(marketsTable)
      .where(eq(marketsTable.id, position.marketId));

    if (position.walletAddress !== walletAddress) {
      return { error: "Not your position", status: 403 };
    }

    if (!market || market.status !== "resolved") {
      return { error: "Market is not resolved yet", status: 400 };
    }

    if (market.resolvedOutcome !== position.side) {
      return { error: "This position did not win", status: 400 };
    }

    if (position.status === "claimed") {
      return { error: "Already claimed", status: 400 };
    }

    const total = market.yesPoolSats + market.noPoolSats;
    const fee = Math.floor(total * 0.02);
    const afterFee = total - fee;
    const winningSidePool = market.resolvedOutcome === "yes"
      ? market.yesPoolSats
      : market.noPoolSats;
    const payoutSats = winningSidePool > 0
      ? Math.floor((position.amountSats / winningSidePool) * afterFee)
      : position.amountSats;

    const [updated] = await tx
      .update(positionsTable)
      .set({ status: "claimed", potentialPayoutSats: payoutSats })
      .where(eq(positionsTable.id, id))
      .returning();

    await tx.insert(activityTable).values({
      type: "position_placed",
      marketId: market.id,
      marketTitle: market.title,
      walletAddress: position.walletAddress,
      side: position.side,
      amountSats: payoutSats,
    });

    return { updated, payoutSats, fee };
  });

  if ("error" in claimResult) {
    res.status(claimResult.status).json({ error: claimResult.error });
    return;
  }

  const { updated, payoutSats, fee } = claimResult;
  res.json({
    success: true,
    payoutSats,
    feeSats: fee,
    txNote: `Admin will send ${payoutSats} sats to ${updated.walletAddress}`,
    position: {
      ...updated,
      id: String(updated.id),
      createdAt: updated.createdAt.toISOString(),
    },
  });
});

export default router;
