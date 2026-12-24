import { pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { users } from "./users";
import { workspaces } from "./workspaces";

/**
 * A workspace's own version of one of Scout's outreach templates (keyed by
 * its id in src/config/templates.ts). Deleting the row restores Scout's
 * default, so improvements to the defaults reach every untouched template.
 */
export const outreachTemplates = pgTable(
  "outreach_templates",
  {
    id: id("tpl"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    /** The default template this replaces, e.g. "no_website". */
    templateKey: text().notNull(),
    /** Emails only; null for messages and call scripts. */
    subject: text(),
    body: text().notNull(),
    updatedById: text().references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [uniqueIndex("outreach_templates_key_idx").on(t.workspaceId, t.templateKey)],
);

export type OutreachTemplateRow = typeof outreachTemplates.$inferSelect;
