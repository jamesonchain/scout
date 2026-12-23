import {
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";

export const businessSourceEnum = pgEnum("business_source", [
  "context_dev",
  "osm",
  "manual",
  "google_places",
]);

/** A social profile a listing gave for the business, e.g. { type: "instagram", url }. */
export type BusinessSocial = { type: string; url: string };

/**
 * Global businesses cache shared by all workspaces. Businesses with a
 * website are deduplicated by normalized domain, those without by a
 * fingerprint of name plus phone, address or spot. Workspaces reference
 * businesses through leads.
 */
export const businesses = pgTable(
  "businesses",
  {
    id: id("biz"),
    name: text().notNull(),
    /** Normalized registrable host, e.g. "smithplumbing.com". */
    domain: text(),
    /** For businesses without a website only: name plus phone, address or spot. See businessFingerprint. */
    fingerprint: text(),
    website: text(),
    phone: text(),
    email: text(),
    address: text(),
    city: text(),
    region: text(),
    postalCode: text(),
    country: text(),
    /** ISO 3166-1 alpha-2, upper case, e.g. "GB". */
    countryCode: text(),
    latitude: doublePrecision(),
    longitude: doublePrecision(),
    category: text(),
    rating: real(),
    reviewCount: integer(),
    /** Social profiles from listings. Profiles found on the website live in business_contacts. */
    socials: jsonb().$type<BusinessSocial[]>(),
    source: businessSourceEnum().notNull(),
    sourceId: text(),
    raw: jsonb(),
    /** When the website was last read for contacts. Contacts are reused for 14 days. */
    enrichedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("businesses_domain_idx").on(t.domain),
    uniqueIndex("businesses_fingerprint_idx").on(t.fingerprint),
    index("businesses_source_idx").on(t.source, t.sourceId),
    index("businesses_city_category_idx").on(t.city, t.category),
    index("businesses_country_idx").on(t.countryCode),
  ],
);

export type Business = typeof businesses.$inferSelect;
export type NewBusiness = typeof businesses.$inferInsert;
