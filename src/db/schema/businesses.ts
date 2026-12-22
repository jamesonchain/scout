import {
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";

export const businessSourceEnum = pgEnum("business_source", [
  "context_dev",
  "osm",
  "manual",
]);

/**
 * Global businesses cache shared by all workspaces. Deduplicated by
 * normalized domain; workspaces reference businesses through leads.
 */
export const businesses = pgTable(
  "businesses",
  {
    id: id("biz"),
    name: text().notNull(),
    /** Normalized registrable host, e.g. "smithplumbing.com". */
    domain: text(),
    website: text(),
    phone: text(),
    email: text(),
    address: text(),
    city: text(),
    region: text(),
    postalCode: text(),
    country: text(),
    latitude: doublePrecision(),
    longitude: doublePrecision(),
    category: text(),
    rating: real(),
    reviewCount: integer(),
    source: businessSourceEnum().notNull(),
    sourceId: text(),
    raw: jsonb(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("businesses_domain_idx").on(t.domain),
    index("businesses_source_idx").on(t.source, t.sourceId),
    index("businesses_city_category_idx").on(t.city, t.category),
  ],
);

export type Business = typeof businesses.$inferSelect;
export type NewBusiness = typeof businesses.$inferInsert;
