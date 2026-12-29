import "server-only";
import * as Sentry from "@sentry/nextjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { searches } from "@/db/schema/searches";
import { capForDev } from "@/config/dev-cap";
import { isOfflineE2e } from "@/lib/offline-e2e";
import { fixtureDiscoveryServices } from "@/server/e2e/fixture-services";
import { checkSearchContacts } from "@/server/enrichment/search-checks";
import { getPlace, placeLocation } from "@/server/places/search";
import { withFoundCount } from "@/lib/search-progress";
import { failSearch, markSearchRunning, updateSearchProgress } from "@/server/searches/progress";
import { DiscoveryError, MAX_RESULTS, type StepRunner, discoverBusinesses } from "./pipeline";
import { liveDiscoveryServices, recordDiscoveryCost } from "./services";
import { saveDiscoveryResults } from "./store";

/** Shown when a search fails for a reason that is not the user's input. */
export const GENERIC_SEARCH_ERROR = "Something went wrong while searching. Please try again.";

/** Runs every step inline: used when no job runner is available. */
export const inlineSteps: StepRunner = (_id, fn) => fn();

/**
 * Runs a queued search, or its next page after "Load more", end to end:
 * discovery, then saving leads. Safe to
 * call more than once: only the runner that claims the search does the work. A DiscoveryError
 * fails the search with its message; other errors are rethrown so the job
 * runner can retry them.
 */
export async function runSearch(
  searchId: string,
  step: StepRunner,
  options: { claimed?: boolean } = {},
): Promise<void> {
  const search = await step("load-search", async () => {
    // Only plain fields: step results are serialized as JSON between retries.
    const [row] = await db
      .select({
        workspaceId: searches.workspaceId,
        createdById: searches.createdById,
        niche: searches.niche,
        location: searches.location,
        radiusKm: searches.radiusKm,
        placeId: searches.placeId,
        status: searches.status,
        tilesDone: searches.tilesDone,
        tileKm: searches.tileKm,
        resultCount: searches.resultCount,
      })
      .from(searches)
      .where(eq(searches.id, searchId))
      .limit(1);
    return row ?? null;
  });
  if (!search || search.status === "completed" || search.status === "failed") return;

  // A runner that already claimed the search (see claimStaleQueuedSearch) skips the claim.
  const started = options.claimed
    ? search.status === "running"
    : await step("mark-running", () => markSearchRunning(searchId));
  if (!started) return;

  try {
    const services = isOfflineE2e() ? await fixtureDiscoveryServices() : liveDiscoveryServices();
    // A city picked or matched when the search started runs on its own coordinates.
    const place = search.placeId
      ? await step("load-place", async () => {
          const found = await getPlace(search.placeId!);
          return found ? placeLocation(found) : null;
        })
      : null;
    const result = await discoverBusinesses(
      { niche: search.niche, location: search.location, radiusKm: search.radiusKm, place },
      {
        step,
        ...services,
        maxResults: capForDev(MAX_RESULTS),
        onProgress: (progress, message) => updateSearchProgress(searchId, progress, message),
        onCost: (cost) => recordDiscoveryCost(cost, { workspaceId: search.workspaceId, searchId }),
      },
      // "Load more" carries on from the tiles the last page reached, on the same grid.
      { tilesDone: search.tilesDone, tileKm: search.tileKm },
    );
    for (const warning of result.warnings) {
      Sentry.captureMessage(`Discovery source failed: ${warning}`, { level: "warning", tags: { searchId } });
    }

    await step("save-results", async () => {
      await updateSearchProgress(searchId, 95, withFoundCount("Saving and scoring leads", result.businesses.length));
      return saveDiscoveryResults({
        searchId,
        workspaceId: search.workspaceId,
        actorId: search.createdById,
        result,
        rankOffset: search.resultCount,
      });
    });
    // The results are showing by now; this fills in how to reach the new businesses that list nothing.
    await checkSearchContacts(searchId, search.workspaceId, step);
  } catch (error) {
    if (error instanceof DiscoveryError) {
      await step("fail-search", () => failSearch(searchId, error.message));
      return;
    }
    throw error;
  }
}

/** Runs a search without a job runner, failing it with a generic message on errors. */
export async function runSearchInline(searchId: string, options: { claimed?: boolean } = {}): Promise<void> {
  try {
    await runSearch(searchId, inlineSteps, options);
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "discovery", searchId } });
    console.error("Search failed", searchId, error);
    await failSearch(searchId, GENERIC_SEARCH_ERROR);
  }
}
