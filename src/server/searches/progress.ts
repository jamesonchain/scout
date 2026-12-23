import "server-only";
import { and, eq, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { searches } from "@/db/schema/searches";

const running = { status: "running" as const, progress: 1, progressMessage: "Starting", error: null };

/**
 * Claims a queued search for one runner by marking it running. Atomic: if
 * two runners race, exactly one gets true.
 */
export async function markSearchRunning(searchId: string): Promise<boolean> {
  const rows = await db
    .update(searches)
    .set({ ...running, startedAt: new Date() })
    .where(and(eq(searches.id, searchId), eq(searches.status, "queued")))
    .returning({ id: searches.id });
  return rows.length > 0;
}

/**
 * Claims a search that has sat in the queue longer than `olderThanMs`, so it
 * can run in the app when the job runner never picked it up. Atomic like
 * markSearchRunning. Measured from the last update, so a search queued
 * again for "Load more" gets the same grace period as a new one.
 */
export async function claimStaleQueuedSearch(searchId: string, olderThanMs: number): Promise<boolean> {
  const rows = await db
    .update(searches)
    .set({ ...running, startedAt: new Date() })
    .where(
      and(
        eq(searches.id, searchId),
        eq(searches.status, "queued"),
        lt(searches.updatedAt, new Date(Date.now() - olderThanMs)),
      ),
    )
    .returning({ id: searches.id });
  return rows.length > 0;
}

/**
 * Streams progress to the UI. Progress only moves forward, so a retried step
 * never makes the bar jump back.
 */
export async function updateSearchProgress(searchId: string, progress: number, message: string): Promise<void> {
  const value = Math.max(0, Math.min(99, Math.round(progress)));
  await db
    .update(searches)
    .set({ progress: sql`greatest(${searches.progress}, ${value})`, progressMessage: message })
    .where(and(eq(searches.id, searchId), eq(searches.status, "running")));
}

/** Marks a search as failed with a message the user can read. */
export async function failSearch(searchId: string, message: string): Promise<void> {
  await db
    .update(searches)
    .set({ status: "failed", error: message, progressMessage: null, completedAt: new Date() })
    .where(eq(searches.id, searchId));
}
