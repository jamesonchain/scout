import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createdAt } from "./_columns";

/**
 * Answers from outside data sources, kept so the same question is not asked
 * twice: geocoded places, OpenStreetMap tiles, map listings. Shared by every
 * workspace, like the businesses cache. `key` names the source and the
 * question, e.g. "nominatim:austin, tx" or "overpass:plumbers:30.21,-97.80".
 */
export const providerCache = pgTable(
  "provider_cache",
  {
    key: text().primaryKey(),
    provider: text().notNull(),
    payload: jsonb().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("provider_cache_expires_idx").on(t.expiresAt)],
);

export type ProviderCacheRow = typeof providerCache.$inferSelect;
