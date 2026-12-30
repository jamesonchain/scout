import "server-only";
import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool as PgPool } from "pg";
import { env } from "@/env";
import { isLocalDatabaseUrl, isPooledDatabaseUrl } from "@/lib/db-url";
import * as schema from "./schema";

/**
 * Postgres (Neon) over WebSockets in development and production. The pooled
 * driver supports interactive transactions, which the credit ledger and
 * webhook handlers rely on. A database on this machine (the e2e test
 * database) is reached over plain TCP with node-postgres instead; both
 * drivers expose the same Drizzle API. Pools are reused across hot reloads.
 */
const globalForDb = globalThis as unknown as { pool?: NeonPool | PgPool };
const local = isLocalDatabaseUrl(env.DATABASE_URL);

const pool =
  globalForDb.pool ??
  (local ? new PgPool({ connectionString: env.DATABASE_URL }) : new NeonPool({ connectionString: env.DATABASE_URL }));
if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;
// Functions open many short connections; Neon's pooled host (…-pooler.…) takes them without running out.
if (process.env.NODE_ENV === "production" && !local && !isPooledDatabaseUrl(env.DATABASE_URL)) {
  console.warn("DATABASE_URL uses Neon's direct host. Use the pooled host (with -pooler) for the app; migrations use the direct one.");
}

const neonDb = () => drizzleNeon({ client: pool as NeonPool, schema, casing: "snake_case" });

export const db: ReturnType<typeof neonDb> = local
  ? (drizzlePg({ client: pool as PgPool, schema, casing: "snake_case" }) as unknown as ReturnType<typeof neonDb>)
  : neonDb();

export type Database = typeof db;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
