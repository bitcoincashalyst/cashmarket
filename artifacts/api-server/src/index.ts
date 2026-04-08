import app from "./app.js";
import { logger } from "./lib/logger.js";
import { db, marketsTable, isNull, or, eq, and } from "@workspace/db";
import { generateMarketAddress } from "./lib/market-address.js";

const rawPort = process.env["PORT"] ?? "3000";
const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

/**
 * Backfill: any market that has no contractAddress, or still has the old
 * shared treasury address, gets a real per-market derived address.
 *
 * Safe to run on every startup — markets that already have a unique address
 * won't match these conditions and are left untouched.
 */
async function backfillMarketAddresses() {
  const CHIPNET_TREASURY = "bchtest:qqjk3nwegtrh3kpnvswyela3xmrsa9d9ngvjl7ce69";
  const MAINNET_TREASURY = "bitcoincash:qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy";

  const markets = await db
    .select({ id: marketsTable.id, contractAddress: marketsTable.contractAddress })
    .from(marketsTable)
    .where(
      or(
        isNull(marketsTable.contractAddress),
        eq(marketsTable.contractAddress, CHIPNET_TREASURY),
        eq(marketsTable.contractAddress, MAINNET_TREASURY),
      )
    );

  if (markets.length === 0) return;

  logger.info({ count: markets.length }, "Backfilling per-market contract addresses");

  for (const m of markets) {
    try {
      const contractAddress = generateMarketAddress(m.id);
      await db
        .update(marketsTable)
        .set({ contractAddress })
        .where(eq(marketsTable.id, m.id));
      logger.info({ marketId: m.id, contractAddress }, "Market address assigned");
    } catch (err) {
      logger.error({ marketId: m.id, err }, "Failed to generate market address");
    }
  }
}

app.listen(port, async (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // Run backfill after server is up
  try {
    await backfillMarketAddresses();
  } catch (err) {
    logger.error({ err }, "Market address backfill failed");
  }
});
