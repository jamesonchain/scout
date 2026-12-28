/**
 * Loads GeoNames cities of 5,000 people or more (cities5000, CC BY 4.0)
 * into the cities and city_names tables, for the location box's
 * suggestions. Downloads the three dump files from download.geonames.org to
 * a temporary folder, or reads them from --dir. Safe to run again: rows are
 * upserted by GeoNames id.
 * Usage: pnpm db:seed-cities [--dir path/with/cities5000.txt]   (DATABASE_URL=... for another database)
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadEnvConfig } from "@next/env";
import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool as PgPool } from "pg";
import { isLocalDatabaseUrl } from "../src/lib/db-url";
import { parseAdmin1, parseCities, parseCountries } from "../src/lib/places/geonames";
import { loadCities } from "../src/server/places/load";

loadEnvConfig(process.cwd());

const SOURCE = "https://download.geonames.org/export/dump";

async function download(dir: string, file: string) {
  const response = await fetch(`${SOURCE}/${file}`);
  if (!response.ok) throw new Error(`GeoNames answered ${response.status} for ${file}`);
  writeFileSync(join(dir, file), Buffer.from(await response.arrayBuffer()));
}

async function files(): Promise<string> {
  const flag = process.argv.indexOf("--dir");
  if (flag !== -1 && process.argv[flag + 1]) return process.argv[flag + 1]!;
  const dir = mkdtempSync(join(tmpdir(), "scout-geonames-"));
  console.log(`Downloading GeoNames dumps to ${dir}`);
  for (const file of ["cities5000.zip", "admin1CodesASCII.txt", "countryInfo.txt"]) await download(dir, file);
  execFileSync("unzip", ["-o", "-q", join(dir, "cities5000.zip"), "-d", dir]);
  return dir;
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Fill it in .env.local.");
  const dir = await files();
  const records = parseCities(
    readFileSync(join(dir, "cities5000.txt"), "utf8"),
    parseAdmin1(readFileSync(join(dir, "admin1CodesASCII.txt"), "utf8")),
    parseCountries(readFileSync(join(dir, "countryInfo.txt"), "utf8")),
  );
  console.log(`Read ${records.length} cities.`);

  const local = isLocalDatabaseUrl(url);
  const pool = local ? new PgPool({ connectionString: url }) : new NeonPool({ connectionString: url });
  const db = (local
    ? drizzlePg({ client: pool as PgPool, casing: "snake_case" })
    : drizzleNeon({ client: pool as NeonPool, casing: "snake_case" })) as unknown as PgDatabase<PgQueryResultHKT>;
  try {
    const started = Date.now();
    const done = await loadCities(db, records, (n, total) => {
      if (n % 10_000 < 1_000 || n === total) console.log(`  ${n} of ${total}`);
    });
    console.log(`Done: ${done.cities} cities and ${done.keys} search keys in ${Math.round((Date.now() - started) / 1000)}s.`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
