import { bigint, index, jsonb, pgTable, real, text } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_columns";
import { workspaces } from "./workspaces";

export type CostProvider =
  | "context_dev"
  | "pagespeed"
  | "ai"
  | "resend"
  | "r2"
  | "overpass"
  | "google_places";

/**
 * One row per paid external API call. Cost is stored in micro-dollars
 * (1 USD = 1,000,000) to keep sub-cent prices exact.
 */
export const usageCosts = pgTable(
  "usage_costs",
  {
    id: id("cost"),
    workspaceId: text().references(() => workspaces.id, { onDelete: "set null" }),
    provider: text().$type<CostProvider>().notNull(),
    operation: text().notNull(),
    units: real().notNull().default(1),
    costMicroUsd: bigint({ mode: "number" }).notNull(),
    /** What the call was for, e.g. ("scan", "scan_…"). */
    referenceType: text(),
    referenceId: text(),
    metadata: jsonb().$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [
    index("usage_costs_created_idx").on(t.createdAt),
    index("usage_costs_workspace_idx").on(t.workspaceId, t.createdAt),
  ],
);

export type UsageCost = typeof usageCosts.$inferSelect;
