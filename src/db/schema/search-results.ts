import { index, integer, pgTable, primaryKey, real, text } from "drizzle-orm/pg-core";
import { createdAt } from "./_columns";
import { leads } from "./leads";
import { searches } from "./searches";

/**
 * Which leads a search found, in result order. A lead is created once per
 * workspace, so a later search that finds the same business links to the
 * existing lead here instead of creating a duplicate.
 */
export const searchResults = pgTable(
  "search_results",
  {
    searchId: text()
      .notNull()
      .references(() => searches.id, { onDelete: "cascade" }),
    leadId: text()
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    /** 0 based position, nearest first. */
    rank: integer().notNull(),
    /** Distance from the search center; null for web search results. */
    distanceKm: real(),
    /** How the business was found: maps, search or osm. */
    via: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.searchId, t.leadId] }), index("search_results_lead_idx").on(t.leadId)],
);

export type SearchResult = typeof searchResults.$inferSelect;
