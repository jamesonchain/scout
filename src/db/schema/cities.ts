import { doublePrecision, index, integer, pgEnum, pgTable, primaryKey, text } from "drizzle-orm/pg-core";

/**
 * Cities of 5,000 people or more, from GeoNames (CC BY 4.0), loaded by
 * `pnpm db:seed-cities`. The location box suggests them as people type,
 * and a search picked from them runs on their coordinates. GeoNames ids
 * are kept as the primary key, so reseeding updates rows in place.
 */
export const cities = pgTable(
  "cities",
  {
    id: integer().primaryKey(),
    name: text().notNull(),
    asciiName: text().notNull(),
    alternateNames: text().array().notNull().default([]),
    /** First level division: "England", "New Hampshire", "Lagos". */
    region: text(),
    countryName: text().notNull(),
    /** ISO 3166-1 alpha-2, upper case. */
    countryCode: text().notNull(),
    latitude: doublePrecision().notNull(),
    longitude: doublePrecision().notNull(),
    population: integer().notNull().default(0),
  },
  (t) => [index("cities_country_idx").on(t.countryCode)],
);

export const cityKeyKindEnum = pgEnum("city_key_kind", ["name", "alternate"]);

/**
 * Every search key of every city: its name, ASCII name and alternate names,
 * lower case with accents and punctuation gone (placeKey). Prefix searches
 * use the text_pattern_ops index, so "man" reads only keys starting "man".
 */
export const cityNames = pgTable(
  "city_names",
  {
    cityId: integer()
      .notNull()
      .references(() => cities.id, { onDelete: "cascade" }),
    key: text().notNull(),
    kind: cityKeyKindEnum().notNull(),
  },
  (t) => [primaryKey({ columns: [t.cityId, t.key] }), index("city_names_key_prefix_idx").using("btree", t.key.op("text_pattern_ops"))],
);

export type City = typeof cities.$inferSelect;
