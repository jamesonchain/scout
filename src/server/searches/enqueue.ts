import "server-only";
import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";
import { searchRequested } from "@/inngest/events";
import { sendJobs } from "@/inngest/send";
import { runSearchInline } from "@/server/discovery/run";
import { failSearch } from "./progress";

export type EnqueueOutcome = "queued" | "inline" | "failed";

/**
 * Starts a search, or its next page, in the background. Sends an Inngest event; if Inngest is
 * not reachable (no keys, or no local Dev Server) the search runs after the
 * response instead, so it still completes. Must be called from a Server
 * Function or Route Handler.
 */
export async function enqueueSearch(search: {
  id: string;
  workspaceId: string;
  /** Tiles already searched: 0 for a new search, more for "Load more". */
  tilesDone?: number;
}): Promise<EnqueueOutcome> {
  try {
    await sendJobs(
      searchRequested.create({
        searchId: search.id,
        workspaceId: search.workspaceId,
        page: String(search.tilesDone ?? 0),
      }),
    );
    return "queued";
  } catch (error) {
    Sentry.captureException(error, { level: "warning", tags: { area: "discovery", fallback: "inline" } });
    try {
      after(() => runSearchInline(search.id));
      return "inline";
    } catch (afterError) {
      Sentry.captureException(afterError, { tags: { area: "discovery" } });
      await failSearch(search.id, "We couldn't start this search. Please try again.");
      return "failed";
    }
  }
}
