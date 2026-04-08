import {
  pgTable,
  text,
  serial,
  integer,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const marketStatusEnum = pgEnum("market_status", [
  "open",
  "resolved",
  "cancelled",
]);

export const resolvedOutcomeEnum = pgEnum("resolved_outcome", ["yes", "no"]);

export const marketsTable = pgTable("markets", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  logoUrl: text("logo_url"),
  status: marketStatusEnum("status").notNull().default("open"),
  outcomeYes: text("outcome_yes").notNull().default("Yes"),
  outcomeNo: text("outcome_no").notNull().default("No"),
  resolvedOutcome: resolvedOutcomeEnum("resolved_outcome"),
  resolutionCriteria: text("resolution_criteria").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  creatorAddress: text("creator_address").notNull(),
  contractAddress: text("contract_address"),
  totalVolumeSats: integer("total_volume_sats").notNull().default(0),
  yesPoolSats: integer("yes_pool_sats").notNull().default(0),
  noPoolSats: integer("no_pool_sats").notNull().default(0),
  positionCount: integer("position_count").notNull().default(0),
  pricePerShareSats: integer("price_per_share_sats").notNull().default(100_000),
  initialYesOdds: integer("initial_yes_odds").notNull().default(50),
  yesOddsSnapshot: integer("yes_odds_snapshot").notNull().default(50),
  snapshotUpdatedAt: timestamp("snapshot_updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  payoutTxHash: text("payout_tx_hash"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertMarketSchema = createInsertSchema(marketsTable).omit({
  id: true,
  createdAt: true,
  totalVolumeSats: true,
  yesPoolSats: true,
  noPoolSats: true,
  positionCount: true,
  resolvedOutcome: true,
  resolvedAt: true,
});

export type InsertMarket = z.infer<typeof insertMarketSchema>;
export type Market = typeof marketsTable.$inferSelect;
