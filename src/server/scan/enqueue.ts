import "server-only";
import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";
import { inngest } from "@/inngest/client";
import { scanRequested } from "@/inngest/events";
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
    await inngest.send(scanIds.map((scanId) => scanRequested.create({ scanId, workspaceId })));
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
