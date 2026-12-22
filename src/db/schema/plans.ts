import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
} from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";

export const billingIntervalEnum = pgEnum("billing_interval", [
  "one_time",
  "monthly",
  "yearly",
]);

export type PlanFeatures = {
  whiteLabel: boolean;
  proposals: boolean;
  watermark: boolean;
};

/**
 * Plans and credit packs. The id is a stable slug (e.g. "starter",
 * "pro_monthly") referenced by code; provider product ids live in env.
 */
export const plans = pgTable("plans", {
  id: text().primaryKey(),
  name: text().notNull(),
  description: text(),
  priceCents: integer().notNull(),
  currency: text().notNull().default("usd"),
  interval: billingIntervalEnum().notNull(),
  /** Lead credits granted per purchase, or per period for subscriptions. */
  credits: integer().notNull(),
  seats: integer().notNull().default(1),
  features: jsonb().$type<PlanFeatures>().notNull(),
  /** Credit packs (top ups) add credits without changing the workspace plan. */
  isTopUp: boolean().notNull().default(false),
  active: boolean().notNull().default(true),
  sortOrder: integer().notNull().default(0),
  ...timestamps,
});

export type Plan = typeof plans.$inferSelect;
