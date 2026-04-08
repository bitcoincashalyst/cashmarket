import {
  pgTable,
  text,
  serial,
  integer,
  boolean,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { marketsTable } from "./markets.js";

export const notificationTypeEnum = pgEnum("notification_type", [
  "new_market",
  "market_resolved",
  "market_won",
]);

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  walletAddress: text("wallet_address").notNull(),
  type: notificationTypeEnum("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  read: boolean("read").notNull().default(false),
  marketId: integer("market_id").references(() => marketsTable.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const notificationPreferencesTable = pgTable(
  "notification_preferences",
  {
    walletAddress: text("wallet_address").primaryKey(),
    newMarkets: boolean("new_markets").notNull().default(true),
    resolvedMarkets: boolean("resolved_markets").notNull().default(true),
    wonMarkets: boolean("won_markets").notNull().default(true),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
);

export type Notification = typeof notificationsTable.$inferSelect;
export type NotificationPreferences =
  typeof notificationPreferencesTable.$inferSelect;
