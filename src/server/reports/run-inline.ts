import "server-only";
import * as Sentry from "@sentry/nextjs";
import { failReportPreview, generateReportPreview } from "./preview";

/** Runs a report preview in the app process, without the job runner. Never throws. */
export async function runReportPreviewInline(reportId: string): Promise<void> {
  try {
    await generateReportPreview(reportId, (_id, fn) => fn());
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "report_preview", reportId, mode: "inline" } });
    await failReportPreview(reportId);
  }
}
