import "server-only";
import { and, eq, lt } from "drizzle-orm";
import { db } from "@/db";
import { scans } from "@/db/schema/scans";

const running = () => ({ status: "running" as const, startedAt: new Date(), error: null });

/** Claims a queued scan for one runner. Atomic: if two runners race, exactly one gets true. */
export async function markScanRunning(scanId: string): Promise<boolean> {
  const rows = await db
    .update(scans)
    .set(running())
    .where(and(eq(scans.id, scanId), eq(scans.status, "queued")))
    .returning({ id: scans.id });
  return rows.length > 0;
}

/** Claims a scan the job runner has left queued for longer than `olderThanMs`. */
export async function claimStaleQueuedScan(scanId: string, olderThanMs: number): Promise<boolean> {
  const rows = await db
    .update(scans)
    .set(running())
    .where(
      and(eq(scans.id, scanId), eq(scans.status, "queued"), lt(scans.createdAt, new Date(Date.now() - olderThanMs))),
    )
    .returning({ id: scans.id });
  return rows.length > 0;
}

/** Marks a scan as failed with a message the user can read. */
export async function failScan(scanId: string, message: string): Promise<void> {
  await db.update(scans).set({ status: "failed", error: message, completedAt: new Date() }).where(eq(scans.id, scanId));
}
