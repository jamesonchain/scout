import "server-only";
import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";
import { contactsRequested, scanRequested } from "@/inngest/events";
import { sendJobs } from "@/inngest/send";
import { isOfflineE2e } from "@/lib/offline-e2e";
import { inlineSteps } from "@/server/discovery/run";
import { enrichFromScan } from "@/server/enrichment/from-scan";
import { failScan } from "./progress";
import { runScanInline } from "./run";

/**
 * Starts scans in the background with one Inngest send. If Inngest is not
 * reachable, the scans run after the response instead, one at a time so
 * Context.dev is never called more than once at a time. Must be called from
 * a Server Function or Route Handler.
 */
export async function enqueueScans(scanIds: string[], workspaceId: string): Promise<"queued" | "inline" | "failed"> {
  if (scanIds.length === 0) return "queued";
  try {
    await sendJobs(scanIds.map((scanId) => scanRequested.create({ scanId, workspaceId })));
    return "queued";
  } catch (error) {
    Sentry.captureException(error, { level: "warning", tags: { area: "scan", fallback: "inline" } });
    try {
      after(async () => {
        for (const scanId of scanIds) await runScanInline(scanId, { workspaceId });
      });
      return "inline";
    } catch (afterError) {
      Sentry.captureException(afterError, { tags: { area: "scan" } });
      await Promise.all(scanIds.map((id) => failScan(id, "We couldn't start this scan. Please try again.")));
      return "failed";
    }
  }
}

/**
 * Finds contacts for leads that reused a cached scan. Best effort: contacts
 * are extra, so a failure is logged and nothing else happens. Off in the
 * offline e2e build, which must make no live calls.
 */
export async function enqueueContacts(scanIds: string[], workspaceId: string): Promise<void> {
  if (scanIds.length === 0 || isOfflineE2e()) return;
  try {
    await sendJobs(scanIds.map((scanId) => contactsRequested.create({ scanId, workspaceId })));
  } catch (error) {
    Sentry.captureException(error, { level: "warning", tags: { area: "enrichment", fallback: "inline" } });
    try {
      after(async () => {
        for (const scanId of scanIds) await enrichFromScan(scanId, inlineSteps, { workspaceId }).catch(() => null);
      });
    } catch (afterError) {
      Sentry.captureException(afterError, { level: "warning", tags: { area: "enrichment" } });
    }
  }
}
