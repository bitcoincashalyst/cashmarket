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
import { marketsTable } from "./markets.js";

export const positionSideEnum = pgEnum("position_side", ["yes", "no"]);

export const positionStatusEnum = pgEnum("position_status", [
  "pending",
  "confirmed",
  "claimed",
  "cancelled",
]);

export const positionsTable = pgTable("positions", {
  id: serial("id").primaryKey(),
  marketId: integer("market_id")
    .notNull()
    .references(() => marketsTable.id),
  walletAddress: text("wallet_address").notNull(),
  side: positionSideEnum("side").notNull(),
  amountSats: integer("amount_sats").notNull(),
  txHash: text("tx_hash"),
  status: positionStatusEnum("status").notNull().default("pending"),
  potentialPayoutSats: integer("potential_payout_sats").notNull().default(0),
  contractAddress: text("contract_address"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertPositionSchema = createInsertSchema(positionsTable).omit({
  id: true,
  createdAt: true,
  potentialPayoutSats: true,
});

export type InsertPosition = z.infer<typeof insertPositionSchema>;
export type Position = typeof positionsTable.$inferSelect;
