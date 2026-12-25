import { index, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_columns";
import { leads } from "./leads";
import { users } from "./users";
import { workspaces } from "./workspaces";

export type LeadEventType =
  | "created"
  | "unlocked"
  | "scanned"
  | "note_added"
  | "stage_changed"
  | "report_created"
  | "report_viewed"
  | "email_drafted"
  | "proposal_sent"
  | "proposal_viewed"
  | "proposal_accepted"
  | "deal_won"
  | "deal_lost"
  | "credit_refunded";

/** Activity timeline for a lead. */
export const leadEvents = pgTable(
  "lead_events",
  {
    id: id("evt"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    leadId: text()
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    actorId: text().references(() => users.id, { onDelete: "set null" }),
    type: text().$type<LeadEventType>().notNull(),
    data: jsonb().$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [
    index("lead_events_lead_created_idx").on(t.leadId, t.createdAt),
    index("lead_events_workspace_created_idx").on(t.workspaceId, t.createdAt),
  ],
);

export type LeadEvent = typeof leadEvents.$inferSelect;
