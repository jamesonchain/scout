import { jsonb, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { leads } from "./leads";
import { reports } from "./reports";
import { users } from "./users";
import { workspaces } from "./workspaces";

/** What to say on a short call: the opening line, the offer and the answer to "how much?". */
export type CallScript = { opening: string; offer: string; priceAnswer: string };

/**
 * Outreach for a business Scout found a phone for but no email: a WhatsApp
 * or SMS opener, two follow ups and a 30 second call script. One set per
 * lead. Scout never sends these; users copy them, open WhatsApp or call.
 */
export const messageDrafts = pgTable(
  "message_drafts",
  {
    id: id("msg"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    leadId: text()
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    reportId: text().references(() => reports.id, { onDelete: "set null" }),
    createdById: text().references(() => users.id, { onDelete: "set null" }),
    opener: text().notNull(),
    followUps: jsonb().$type<string[]>().notNull(),
    callScript: jsonb().$type<CallScript>().notNull(),
    model: text(),
    ...timestamps,
  },
  (t) => [uniqueIndex("message_drafts_lead_idx").on(t.leadId)],
);

export type MessageDraft = typeof messageDrafts.$inferSelect;
