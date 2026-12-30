import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { businesses } from "./businesses";
import { scans } from "./scans";
import { searches } from "./searches";
import { workspaces } from "./workspaces";

export type LeadContact = {
  type: "email" | "phone" | "social" | "form";
  value: string;
  label?: string;
  source?: string;
};

/** A business saved into a workspace. One row per workspace per business. */
export const leads = pgTable(
  "leads",
  {
    id: id("lead"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    businessId: text()
      .notNull()
      .references(() => businesses.id, { onDelete: "restrict" }),
    searchId: text().references(() => searches.id, { onDelete: "set null" }),
    latestScanId: text().references(() => scans.id, { onDelete: "set null" }),
    /** Denormalized from the latest scan for fast sorting and filtering. */
    opportunityScore: integer(),
    contacts: jsonb().$type<LeadContact[]>().notNull().default([]),
    notes: text(),
    tags: text().array().notNull().default([]),
    /** Set when a credit was spent to unlock the full lead. */
    unlockedAt: timestamp({ withTimezone: true }),
    archivedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("leads_workspace_business_idx").on(t.workspaceId, t.businessId),
    index("leads_workspace_score_idx").on(t.workspaceId, t.opportunityScore),
    // The Leads table: a workspace's leads, newest first.
    index("leads_workspace_created_idx").on(t.workspaceId, t.createdAt),
    index("leads_search_idx").on(t.searchId),
  ],
);

export type Lead = typeof leads.$inferSelect;
export type NewLead = typeof leads.$inferInsert;
