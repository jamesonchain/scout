import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { searches } from "@/db/schema/searches";

/** Marks a queued search as running. Returns false if it already finished. */
export async function markSearchRunning(searchId: string): Promise<boolean> {
  const rows = await db
    .update(searches)
    .set({ status: "running", startedAt: new Date(), progress: 1, progressMessage: "Starting", error: null })
    .where(and(eq(searches.id, searchId), inArray(searches.status, ["queued", "running"])))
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
