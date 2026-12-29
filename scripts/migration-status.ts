/**
 * Read only: lists the migrations in ./drizzle against the ones a database
 * has applied (drizzle.__drizzle_migrations), matched by the same file hash
 * and timestamp drizzle-kit records. Prints migration names, never the
 * connection string. Exits 1 when any migration is missing.
 * Usage: pnpm db:status   (DATABASE_URL=... for another database)
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import { Pool } from "pg";

loadEnvConfig(process.cwd());

type Journal = { entries: { idx: number; tag: string; when: number }[] };

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  const host = new URL(url).hostname;
  const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as Journal;
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    const exists = await pool.query<{ ok: boolean }>(`select to_regclass('drizzle.__drizzle_migrations') is not null as ok`);
    const applied = exists.rows[0]?.ok
      ? (await pool.query<{ hash: string; created_at: string }>(`select hash, created_at from drizzle.__drizzle_migrations`)).rows
      : [];
    const hashes = new Set(applied.map((row) => row.hash));
    const times = new Set(applied.map((row) => String(row.created_at)));

    console.log(`Database host: ${host.replace(/^([^.]{4})[^.]*/, "$1…")}`);
    console.log(`Repo: ${journal.entries.length} migrations. Database: ${applied.length} applied.\n`);
    const missing: string[] = [];
    for (const entry of journal.entries) {
      const sql = readFileSync(`drizzle/${entry.tag}.sql`, "utf8");
      const hash = createHash("sha256").update(sql).digest("hex");
      const state = hashes.has(hash) ? "applied" : times.has(String(entry.when)) ? "applied (file changed since)" : "MISSING";
      if (state === "MISSING") missing.push(entry.tag);
      console.log(`${state.padEnd(28)} ${entry.tag}`);
    }
    console.log(missing.length ? `\n${missing.length} missing: ${missing.join(", ")}` : "\nUp to date.");
    process.exitCode = missing.length ? 1 : 0;
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message.replace(/postgres(ql)?:\/\/\S+/g, "<database url>") : error);
  process.exit(1);
});
