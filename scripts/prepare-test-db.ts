/**
 * Brings the local e2e test database up to date: runs every migration and
 * seeds the plans. Reads DATABASE_URL_TEST and refuses anything that is not
 * a database on this machine, so it can never touch Neon.
 * Usage: pnpm db:test:prepare
 */
import { loadEnvConfig } from "@next/env";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { PLANS } from "../src/config/plans";
import { plans } from "../src/db/schema/plans";
import { isLocalDatabaseUrl } from "../src/lib/db-url";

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
    console.log(`Test database ready: migrations applied, ${PLANS.length} plans seeded.`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
