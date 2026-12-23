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

/**
 * Queues the next page of a finished search for "Load more". Atomic, and only
 * when tiles are left to search, so a double click queues one page. Returns
 * what the job needs, or null when there is nothing more to load.
 */
export async function requeueSearchForMore(
  workspaceId: string,
  searchId: string,
): Promise<{ id: string; workspaceId: string; tilesDone: number } | null> {
  const [row] = await db
    .update(searches)
    .set({ status: "queued", progress: 0, progressMessage: null, error: null, completedAt: null })
    .where(
      and(
        eq(searches.id, searchId),
        eq(searches.workspaceId, workspaceId),
        eq(searches.status, "completed"),
        lt(searches.tilesDone, searches.tilesTotal),
      ),
    )
    .returning({ id: searches.id, workspaceId: searches.workspaceId, tilesDone: searches.tilesDone });
  return row ?? null;
}
