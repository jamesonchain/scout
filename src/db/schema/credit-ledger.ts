import { index, integer, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_columns";
import { leads } from "./leads";
import { orders } from "./orders";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const creditReasonEnum = pgEnum("credit_reason", [
  "trial_grant",
  "purchase",
  "subscription_renewal",
  "top_up",
  "lead_unlock",
  "refund_revoke",
  "adjustment",
]);

/**
 * Append-only credit ledger. Balance = SUM(delta) per workspace.
 * Grants are positive, spends and revocations negative. The idempotency
 * key makes webhook-driven grants and retries safe.
 */
export const creditLedger = pgTable(
  "credit_ledger",
  {
    id: id("cred"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    delta: integer().notNull(),
    reason: creditReasonEnum().notNull(),
    orderId: text().references(() => orders.id, { onDelete: "set null" }),
    leadId: text().references(() => leads.id, { onDelete: "set null" }),
    actorId: text().references(() => users.id, { onDelete: "set null" }),
    idempotencyKey: text().notNull().unique(),
    note: text(),
    createdAt: createdAt(),
  },
  (t) => [index("credit_ledger_workspace_idx").on(t.workspaceId, t.createdAt)],
);

export type CreditLedgerEntry = typeof creditLedger.$inferSelect;
export type CreditReason = (typeof creditReasonEnum.enumValues)[number];
