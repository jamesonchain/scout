import { date, index, integer, pgTable, text } from "drizzle-orm/pg-core";
import type { ManualCostCategory } from "@/config/admin";
import { createdAt, id } from "./_columns";
import { users } from "./users";

/**
 * Costs paid outside the app (ads, marketing, tools, hosting), entered by an
 * admin so the profit report is complete. Money in minor units (cents).
 */
export const manualCosts = pgTable(
  "manual_costs",
  {
    id: id("mcost"),
    /** The day the cost was incurred, in UTC. */
    incurredOn: date({ mode: "string" }).notNull(),
    category: text().$type<ManualCostCategory>().notNull(),
    description: text().notNull(),
    currency: text().notNull().default("usd"),
    amountCents: integer().notNull(),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("manual_costs_incurred_idx").on(t.incurredOn)],
);

export type ManualCost = typeof manualCosts.$inferSelect;
