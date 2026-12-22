import { index, jsonb, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { leads } from "./leads";
import { reports } from "./reports";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const emailDraftKindEnum = pgEnum("email_draft_kind", [
  "initial",
  "follow_up_1",
  "follow_up_2",
]);

export const emailToneEnum = pgEnum("email_tone", ["friendly", "direct", "expert"]);

/**
 * AI-written outreach drafts. Scout never sends these; users copy them or
 * open them in their own mail client.
 */
export const emailDrafts = pgTable(
  "email_drafts",
  {
    id: id("draft"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    leadId: text()
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    reportId: text().references(() => reports.id, { onDelete: "set null" }),
    createdById: text().references(() => users.id, { onDelete: "set null" }),
    kind: emailDraftKindEnum().notNull(),
    tone: emailToneEnum(),
    subject: text().notNull(),
    subjectOptions: jsonb().$type<string[]>().notNull().default([]),
    body: text().notNull(),
    model: text(),
    ...timestamps,
  },
  (t) => [index("email_drafts_lead_idx").on(t.leadId)],
);

export type EmailDraft = typeof emailDrafts.$inferSelect;
