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

const FOUND_SUFFIX = / · (\d+) found so far$/;

/** A progress message with the businesses found so far: "Searching for dentists · 23 found so far". */
export function withFoundCount(message: string, found: number): string {
  return found > 0 ? `${message} · ${found} found so far` : message;
}

/** Splits a progress message into its text and the count of businesses found so far, if it has one. */
export function splitFoundCount(message: string | null): { text: string | null; found: number | null } {
  if (!message) return { text: message, found: null };
  const match = FOUND_SUFFIX.exec(message);
  return match ? { text: message.slice(0, match.index), found: Number(match[1]) } : { text: message, found: null };
}

/** The steps a search really runs, with the progress value each one starts at (see discoverBusinesses). */
export const SEARCH_STEPS = [
  { label: "Finding the area", from: 0 },
  { label: "Finding businesses", from: 15 },
  { label: "Checking the web for business websites", from: 88 },
  { label: "Removing duplicates, saving and scoring leads", from: 90 },
] as const;

/** Index of the step a search at `progress` is on. */
export function currentSearchStep(progress: number): number {
  return SEARCH_STEPS.findLastIndex((step) => progress >= step.from);
}
