import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
} from "drizzle-orm/pg-core";
import { positionsTable } from "./positions.js";

export const referralsTable = pgTable("referrals", {
  id: serial("id").primaryKey(),
  referrerAddress: text("referrer_address").notNull(),
  refereeAddress: text("referee_address").notNull(),
  positionId: integer("position_id")
    .notNull()
    .references(() => positionsTable.id),
  pointsAwarded: integer("points_awarded").notNull().default(1000),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Referral = typeof referralsTable.$inferSelect;
