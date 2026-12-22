import "server-only";
import { after } from "next/server";
import { runSearchInline } from "@/server/discovery/run";
import { claimStaleQueuedSearch } from "./progress";

/** How long a search may wait for the job runner before the app runs it. */
export const QUEUE_RESCUE_AFTER_MS = 45_000;

/**
 * Runs a search in the app if the job runner has not picked it up in time,
 * for example when Inngest is not synced or is backed up. Only one caller
 * can claim it. Returns true if this call started it.
 */
export async function rescueQueuedSearch(searchId: string): Promise<boolean> {
  const claimed = await claimStaleQueuedSearch(searchId, QUEUE_RESCUE_AFTER_MS);
  if (claimed) after(() => runSearchInline(searchId, { claimed: true }));
  return claimed;
}
