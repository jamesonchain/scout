import "server-only";
import { isOfflineE2e } from "@/lib/offline-e2e";
import { inngest } from "./client";

/** Thrown instead of sending when jobs cannot reach Inngest by design. */
export class JobsOfflineError extends Error {
  constructor() {
    super("Background jobs are offline on the end-to-end test server");
    this.name = "JobsOfflineError";
  }
}

/**
 * Sends job events to Inngest. On the offline e2e server it throws without
 * touching the network, so callers take their inline fallback, exactly as
 * they do when Inngest is unreachable.
 */
export async function sendJobs(events: Parameters<typeof inngest.send>[0]) {
  if (isOfflineE2e()) throw new JobsOfflineError();
  return inngest.send(events);
}
