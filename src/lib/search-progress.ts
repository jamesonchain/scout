import type { JobStatus } from "@/db/schema/searches";

/** What the browser needs to draw a search's progress. */
export type SearchSnapshot = {
  status: JobStatus;
  progress: number;
  message: string | null;
  resultCount: number;
  error: string | null;
};

/** After this long, a search that never finished is treated as stalled. */
export const STALLED_AFTER_MS = 30 * 60 * 1000;

export function isTerminal(status: JobStatus): boolean {
  return status === "completed" || status === "failed";
}

/** True for a queued or running search that has made no progress for too long. */
export function isStalled(search: { status: JobStatus; createdAt: Date | string }, now = Date.now()): boolean {
  if (isTerminal(search.status)) return false;
  return now - new Date(search.createdAt).getTime() > STALLED_AFTER_MS;
}

/** True when two snapshots would render the same. */
export function sameSnapshot(a: SearchSnapshot | null, b: SearchSnapshot): boolean {
  return (
    a !== null &&
    a.status === b.status &&
    a.progress === b.progress &&
    a.message === b.message &&
    a.resultCount === b.resultCount &&
    a.error === b.error
  );
}
