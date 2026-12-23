import * as Sentry from "@sentry/nextjs";
import { GENERIC_SEARCH_ERROR, runSearch } from "@/server/discovery/run";
import type { StepRunner } from "@/server/discovery/pipeline";
import { failSearch } from "@/server/searches/progress";
import { inngest } from "../client";
import { searchRequested } from "../events";
import { CONTEXT_DEV_CONCURRENCY } from "./run-scan";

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
    // One run per search page, so "Load more" is not dropped as a repeat; shares the Context.dev limit with scans, 2 per workspace.
    idempotency: 'event.data.searchId + "-" + event.data.page',
    concurrency: [CONTEXT_DEV_CONCURRENCY, { key: "event.data.workspaceId", limit: 2 }],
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
