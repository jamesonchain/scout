import * as Sentry from "@sentry/nextjs";
import type { StepRunner } from "@/server/discovery/pipeline";
import { failScan } from "@/server/scan/progress";
import { GENERIC_SCAN_ERROR, runScan } from "@/server/scan/run";
import { inngest } from "../client";
import { scanRequested } from "../events";

/** Shared with discovery searches: the Context.dev account allows two calls at once. */
export const CONTEXT_DEV_CONCURRENCY = { key: '"context-dev"', scope: "env" as const, limit: 2 };

/**
 * Scans one website as a durable job. Each external call is its own step,
 * so a retry resumes where the run stopped and never pays twice.
 */
export const runScanFunction = inngest.createFunction(
  {
    id: "run-scan",
    name: "Scan website",
    triggers: [scanRequested],
    retries: 2,
    idempotency: "event.data.scanId",
    concurrency: [CONTEXT_DEV_CONCURRENCY, { key: "event.data.workspaceId", limit: 2 }],
    onFailure: async ({ event, error }) => {
      const scanId = event.data.event.data.scanId;
      Sentry.captureException(error, { tags: { area: "scan", scanId } });
      await failScan(scanId, GENERIC_SCAN_ERROR);
    },
  },
  async ({ event, step }) => {
    const steps: StepRunner = (id, fn) => step.run(id, fn) as ReturnType<typeof fn>;
    await runScan(event.data.scanId, steps, { workspaceId: event.data.workspaceId });
    return { scanId: event.data.scanId };
  },
);
