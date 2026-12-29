import { doublePrecision, index, integer, pgTable, text } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { users } from "./users";
import { workspaces } from "./workspaces";

/**
 * A line item someone saved from a quote to reuse, like "Logo refresh, 6
 * hours". Shared with the whole workspace. With a price it is a fixed fee;
 * without one it is priced at the quoting person's hourly rate.
 */
export const quoteServices = pgTable(
  "quote_services",
  {
    id: id("qsv"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    createdById: text().references(() => users.id, { onDelete: "set null" }),
    title: text().notNull(),
    description: text(),
    hours: doublePrecision().notNull().default(0),
    /** A fixed price in minor units, or null to price by the hour. */
    priceCents: integer(),
    ...timestamps,
  },
  (t) => [index("quote_services_workspace_idx").on(t.workspaceId)],
);

export type QuoteService = typeof quoteServices.$inferSelect;
