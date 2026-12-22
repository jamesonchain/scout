import "server-only";
import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";
import { inngest } from "@/inngest/client";
import { searchRequested } from "@/inngest/events";
import { runSearchInline } from "@/server/discovery/run";
import { failSearch } from "./progress";

export type EnqueueOutcome = "queued" | "inline" | "failed";

/**
 * Starts a search in the background. Sends an Inngest event; if Inngest is
 * not reachable (no keys, or no local Dev Server) the search runs after the
 * response instead, so it still completes. Must be called from a Server
 * Function or Route Handler.
 */
export async function enqueueSearch(search: { id: string; workspaceId: string }): Promise<EnqueueOutcome> {
  try {
    await inngest.send(searchRequested.create({ searchId: search.id, workspaceId: search.workspaceId }));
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
