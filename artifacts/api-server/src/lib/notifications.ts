import {
  db,
  notificationsTable,
  notificationPreferencesTable,
  eq,
  and,
  inArray,
} from "@workspace/db";

export async function createNotification({
  walletAddress,
  type,
  title,
  message,
  marketId,
}: {
  walletAddress: string;
  type: "new_market" | "market_resolved" | "market_won";
  title: string;
  message: string;
  marketId?: number;
}) {
  await db.insert(notificationsTable).values({
    walletAddress,
    type,
    title,
    message,
    marketId: marketId ?? null,
  });
}

export async function notifyNewMarket(
  marketId: number,
  marketTitle: string,
  category: string,
) {
  const prefs = await db.select().from(notificationPreferencesTable).where(
    eq(notificationPreferencesTable.newMarkets, true),
  );

  if (prefs.length === 0) return;

  await db.insert(notificationsTable).values(
    prefs.map((p) => ({
      walletAddress: p.walletAddress,
      type: "new_market" as const,
      title: "New Market Available",
      message: `"${marketTitle}" is now open for trading in ${category}.`,
      marketId,
    })),
  );
}

export async function notifyMarketResolved(
  marketId: number,
  marketTitle: string,
  outcome: "yes" | "no",
  outcomeLabel: string,
  positions: Array<{
    walletAddress: string;
    side: string;
    amountSats: number;
  }>,
) {
  if (positions.length === 0) return;

  const wallets = [...new Set(positions.map((p) => p.walletAddress))];

  const prefs = await db
    .select()
    .from(notificationPreferencesTable)
    .where(inArray(notificationPreferencesTable.walletAddress, wallets));

  const resolvedPrefsSet = new Set(
    prefs
      .filter((p) => p.resolvedMarkets)
      .map((p) => p.walletAddress),
  );
  const wonPrefsSet = new Set(
    prefs.filter((p) => p.wonMarkets).map((p) => p.walletAddress),
  );

  const rows: Array<{
    walletAddress: string;
    type: "market_resolved" | "market_won";
    title: string;
    message: string;
    marketId: number;
  }> = [];

  const processedWallets = new Set<string>();

  for (const pos of positions) {
    const wallet = pos.walletAddress;
    const won = pos.side === outcome;

    if (!processedWallets.has(wallet)) {
      processedWallets.add(wallet);

      if (resolvedPrefsSet.has(wallet) || wonPrefsSet.has(wallet)) {
        if (won && wonPrefsSet.has(wallet)) {
          rows.push({
            walletAddress: wallet,
            type: "market_won",
            title: "You Won!",
            message: `Your ${pos.side.toUpperCase()} position on "${marketTitle}" paid out. Outcome: ${outcomeLabel}.`,
            marketId,
          });
        } else if (!won && resolvedPrefsSet.has(wallet)) {
          rows.push({
            walletAddress: wallet,
            type: "market_resolved",
            title: "Market Resolved",
            message: `"${marketTitle}" resolved ${outcomeLabel}. Better luck next time.`,
            marketId,
          });
        } else if (won && resolvedPrefsSet.has(wallet) && !wonPrefsSet.has(wallet)) {
          rows.push({
            walletAddress: wallet,
            type: "market_resolved",
            title: "Market Resolved",
            message: `"${marketTitle}" resolved ${outcomeLabel}.`,
            marketId,
          });
        }
      }
    }
  }

  if (rows.length > 0) {
    await db.insert(notificationsTable).values(rows);
  }
}

export async function getOrCreatePreferences(walletAddress: string) {
  const [existing] = await db
    .select()
    .from(notificationPreferencesTable)
    .where(eq(notificationPreferencesTable.walletAddress, walletAddress));

  if (existing) return existing;

  const [created] = await db
    .insert(notificationPreferencesTable)
    .values({ walletAddress })
    .returning();

  return created;
}
