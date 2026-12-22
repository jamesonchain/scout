import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { plans } from "./plans";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "paid",
  "partially_refunded",
  "refunded",
  "failed",
  "canceled",
]);

/**
 * Payments received through the payment provider. All money in minor units
 * (cents). Fees and chargebacks are tracked for the admin profit records.
 */
export const orders = pgTable(
  "orders",
  {
    id: id("ord"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "restrict" }),
    userId: text().references(() => users.id, { onDelete: "set null" }),
    planId: text()
      .notNull()
      .references(() => plans.id),
    provider: text().notNull(),
    providerOrderId: text().notNull(),
    providerCheckoutId: text(),
    providerCustomerId: text(),
    providerSubscriptionId: text(),
    billingReason: text(),
    status: orderStatusEnum().notNull().default("pending"),
    currency: text().notNull().default("usd"),
    amountCents: integer().notNull(),
    taxCents: integer().notNull().default(0),
    feeCents: integer().notNull().default(0),
    refundedCents: integer().notNull().default(0),
    chargebackCents: integer().notNull().default(0),
    /** Latest dispute status from the provider, e.g. needs_response, won or lost. */
    disputeStatus: text(),
    creditsGranted: integer().notNull().default(0),
    invoiceUrl: text(),
    metadata: jsonb().$type<Record<string, unknown>>(),
    paidAt: timestamp({ withTimezone: true }),
    refundedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("orders_provider_order_idx").on(t.provider, t.providerOrderId),
    index("orders_workspace_created_idx").on(t.workspaceId, t.createdAt),
  ],
);

export type Order = typeof orders.$inferSelect;
