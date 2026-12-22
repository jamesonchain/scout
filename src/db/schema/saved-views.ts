import { index, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { users } from "./users";
import { workspaces } from "./workspaces";

/** A named set of leads table filters, sorting and columns, shared with the workspace. */
export const savedViews = pgTable(
  "saved_views",
  {
    id: id("view"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    createdById: text().references(() => users.id, { onDelete: "set null" }),
    name: text().notNull(),
    /** LeadsViewState, validated with Zod on read and write. */
    state: jsonb().$type<Record<string, unknown>>().notNull(),
    ...timestamps,
  },
  (t) => [index("saved_views_workspace_idx").on(t.workspaceId)],
);

export type SavedView = typeof savedViews.$inferSelect;
