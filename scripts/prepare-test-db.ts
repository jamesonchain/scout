/**
 * Brings the local e2e test database up to date: runs every migration and
 * seeds the plans and the recorded cities the location field suggests, and
 * empties the rate limit buckets so every run starts with fresh limits (all
 * tests share one IP address). Reads DATABASE_URL_TEST and refuses anything that is not
 * a database on this machine, so it can never touch Neon.
 * Usage: pnpm db:test:prepare
 */
import { readFileSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { PLANS } from "../src/config/plans";
import { plans } from "../src/db/schema/plans";
import { rateLimitBuckets } from "../src/db/schema/rate-limits";
import { isLocalDatabaseUrl } from "../src/lib/db-url";
import type { CityRecord } from "../src/lib/places/geonames";
import { loadCities } from "../src/server/places/load";

/** Real GeoNames rows for the prefixes the tests type (man, lagos, sao, london...). */
const CITIES_FIXTURE = "src/lib/places/__fixtures__/geonames-cities.json";

loadEnvConfig(process.cwd());

async function main() {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) throw new Error("DATABASE_URL_TEST is not set. See .env.example.");
  if (!isLocalDatabaseUrl(url)) throw new Error("DATABASE_URL_TEST must point at a local database (docker compose).");

  const pool = new Pool({ connectionString: url });
  const db = drizzle({ client: pool, casing: "snake_case" });
  try {
    await migrate(db, { migrationsFolder: "./drizzle" });
    await db
      .insert(plans)
      .values(PLANS.map((p) => ({ ...p, currency: "usd", active: true })))
      .onConflictDoUpdate({
        target: plans.id,
        set: {
          name: sql`excluded.name`,
          priceCents: sql`excluded.price_cents`,
          credits: sql`excluded.credits`,
          seats: sql`excluded.seats`,
          features: sql`excluded.features`,
          updatedAt: sql`now()`,
        },
      });
    await db.delete(rateLimitBuckets);
    const cities = JSON.parse(readFileSync(CITIES_FIXTURE, "utf8")) as CityRecord[];
    await loadCities(db, cities);
    console.log(`Test database ready: migrations applied, ${PLANS.length} plans and ${cities.length} cities seeded.`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
