import { inArray, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { cities, cityNames } from "@/db/schema/cities";
import type { CityRecord } from "@/lib/places/geonames";

const CITY_BATCH = 1_000;
const KEY_BATCH = 5_000;

/**
 * Upserts cities and replaces their search keys, a batch at a time. Takes
 * any Drizzle Postgres database, so the seed script (Neon or local) and the
 * e2e test database load the same way. Safe to run again.
 */
export async function loadCities(
  db: PgDatabase<PgQueryResultHKT>,
  records: CityRecord[],
  onProgress?: (done: number, total: number) => void,
): Promise<{ cities: number; keys: number }> {
  let keys = 0;
  for (let i = 0; i < records.length; i += CITY_BATCH) {
    const batch = records.slice(i, i + CITY_BATCH);
    await db
      .insert(cities)
      .values(
        batch.map((c) => ({
          id: c.id,
          name: c.name,
          asciiName: c.asciiName,
          alternateNames: c.alternateNames,
          region: c.region,
          countryName: c.country,
          countryCode: c.countryCode,
          latitude: c.latitude,
          longitude: c.longitude,
          population: c.population,
        })),
      )
      .onConflictDoUpdate({
        target: cities.id,
        set: {
          name: sql`excluded.name`,
          asciiName: sql`excluded.ascii_name`,
          alternateNames: sql`excluded.alternate_names`,
          region: sql`excluded.region`,
          countryName: sql`excluded.country_name`,
          countryCode: sql`excluded.country_code`,
          latitude: sql`excluded.latitude`,
          longitude: sql`excluded.longitude`,
          population: sql`excluded.population`,
        },
      });
    await db.delete(cityNames).where(
      inArray(
        cityNames.cityId,
        batch.map((c) => c.id),
      ),
    );
    const rows = batch.flatMap((c) => c.keys.map(({ key, kind }) => ({ cityId: c.id, key, kind })));
    for (let j = 0; j < rows.length; j += KEY_BATCH) await db.insert(cityNames).values(rows.slice(j, j + KEY_BATCH));
    keys += rows.length;
    onProgress?.(Math.min(i + CITY_BATCH, records.length), records.length);
  }
  return { cities: records.length, keys };
}
