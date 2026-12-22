/**
 * Seeds reference data (plans). Safe to run repeatedly: rows are upserted.
 * Usage: pnpm db:seed
 */
import { loadEnvConfig } from "@next/env";
import { Pool } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import { PLANS } from "../src/config/plans";
import { plans } from "../src/db/schema/plans";

loadEnvConfig(process.cwd());

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Fill it in .env.local.");

  const pool = new Pool({ connectionString: url });
  const db = drizzle({ client: pool, casing: "snake_case" });

  await db
    .insert(plans)
    .values(PLANS.map((p) => ({ ...p, currency: "usd", active: true })))
    .onConflictDoUpdate({
      target: plans.id,
      set: {
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        priceCents: sql`excluded.price_cents`,
        interval: sql`excluded.interval`,
        credits: sql`excluded.credits`,
        seats: sql`excluded.seats`,
        features: sql`excluded.features`,
        isTopUp: sql`excluded.is_top_up`,
        sortOrder: sql`excluded.sort_order`,
        updatedAt: sql`now()`,
      },
    });

  console.log(`Seeded ${PLANS.length} plans.`);
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
