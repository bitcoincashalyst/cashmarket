import {
  pgTable,
  text,
  serial,
  integer,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { marketsTable } from "./markets.js";

export const activityTypeEnum = pgEnum("activity_type", [
  "market_created",
  "position_placed",
  "market_resolved",
]);

export const activityTable = pgTable("activity", {
  id: serial("id").primaryKey(),
  type: activityTypeEnum("type").notNull(),
  marketId: integer("market_id")
    .notNull()
    .references(() => marketsTable.id),
  marketTitle: text("market_title").notNull(),
  walletAddress: text("wallet_address"),
  side: text("side"),
  amountSats: integer("amount_sats"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Activity = typeof activityTable.$inferSelect;
