import "server-only";
import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";
import { reportPreviewRequested } from "@/inngest/events";
import { sendJobs } from "@/inngest/send";
import { runReportPreviewInline } from "./run-inline";

/**
 * Starts a report's preview generation in the background. If Inngest is not
 * reachable it runs after the response instead. Must be called from a
 * Server Function or Route Handler.
 */
export async function enqueueReportPreview(reportId: string, workspaceId: string): Promise<"queued" | "inline"> {
  try {
    await sendJobs(reportPreviewRequested.create({ reportId, workspaceId }));
    return "queued";
  } catch (error) {
    Sentry.captureException(error, { level: "warning", tags: { area: "report_preview", fallback: "inline" } });
    after(() => runReportPreviewInline(reportId));
    return "inline";
  }
}
