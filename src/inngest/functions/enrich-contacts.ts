import type { StepRunner } from "@/server/discovery/pipeline";
import { enrichFromScan } from "@/server/enrichment/from-scan";
import { inngest } from "../client";
import { contactsRequested } from "../events";
import { CONTEXT_DEV_CONCURRENCY } from "./run-scan";

/** Finds a business's public contacts when its lead reused a cached scan. */
export const enrichContactsFunction = inngest.createFunction(
  {
    id: "enrich-contacts",
    name: "Find contacts",
    triggers: [contactsRequested],
    retries: 2,
    idempotency: "event.data.scanId",
    concurrency: [CONTEXT_DEV_CONCURRENCY],
  },
  async ({ event, step }) => {
    const steps: StepRunner = (id, fn) => step.run(id, fn) as ReturnType<typeof fn>;
    const result = await enrichFromScan(event.data.scanId, steps, { workspaceId: event.data.workspaceId });
    return { scanId: event.data.scanId, contacts: result?.contacts ?? null };
  },
);
