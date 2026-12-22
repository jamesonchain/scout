import * as Sentry from "@sentry/nextjs";
import { GENERIC_SEARCH_ERROR, runSearch } from "@/server/discovery/run";
import type { StepRunner } from "@/server/discovery/pipeline";
import { failSearch } from "@/server/searches/progress";
import { inngest } from "../client";
import { searchRequested } from "../events";

/**
 * Runs a discovery search as a durable job. Each provider call is its own
 * step, so a retry resumes where the run stopped and never pays twice.
 */
export const runSearchFunction = inngest.createFunction(
  {
    id: "run-search",
    name: "Run discovery search",
    triggers: [searchRequested],
    retries: 2,
    // One search per event, at most 2 at once per workspace and 10 overall.
    idempotency: "event.data.searchId",
    concurrency: [{ key: "event.data.workspaceId", limit: 2 }, { limit: 10 }],
    onFailure: async ({ event, error }) => {
      const searchId = event.data.event.data.searchId;
      Sentry.captureException(error, { tags: { area: "discovery", searchId } });
      await failSearch(searchId, GENERIC_SEARCH_ERROR);
    },
  },
  async ({ event, step }) => {
    const steps: StepRunner = (id, fn) => step.run(id, fn) as ReturnType<typeof fn>;
    await runSearch(event.data.searchId, steps);
    return { searchId: event.data.searchId };
  },
);
