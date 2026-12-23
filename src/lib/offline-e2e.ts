import { isLocalDatabaseUrl } from "@/lib/db-url";

/**
 * True only on the end-to-end test server: SCOUT_E2E_OFFLINE is "1" and the
 * database is on this machine. Offline, background jobs run inline and paid
 * services are replaced by recorded responses, so tests never reach the
 * network. The database check means it can never switch on against Neon.
 */
export function isOfflineE2e(source: Record<string, string | undefined> = process.env): boolean {
  return source.SCOUT_E2E_OFFLINE === "1" && isLocalDatabaseUrl(source.DATABASE_URL ?? "");
}
