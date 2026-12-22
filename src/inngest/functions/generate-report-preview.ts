import * as Sentry from "@sentry/nextjs";
import { NonRetriableError } from "inngest";
import { AiError } from "@/server/ai";
import type { StepRunner } from "@/server/discovery/pipeline";
import { failReportPreview, generateReportPreview } from "@/server/reports/preview";
import { inngest } from "../client";
import { reportPreviewRequested } from "../events";

/**
 * Writes a report's redesign copy and renders its preview image. Permanent
 * AI errors (no key, bad request) stop retries; the report shows a retry.
 */
export const generateReportPreviewFunction = inngest.createFunction(
  {
    id: "generate-report-preview",
    name: "Generate report preview",
    triggers: [reportPreviewRequested],
    retries: 2,
    concurrency: [{ key: "event.data.workspaceId", limit: 3 }],
    onFailure: async ({ event, error }) => {
      const reportId = event.data.event.data.reportId;
      Sentry.captureException(error, { tags: { area: "report_preview", reportId } });
      await failReportPreview(reportId);
    },
  },
  async ({ event, step }) => {
    // Raised inside the step, so Inngest sees it before deciding to retry.
    const steps: StepRunner = (id, fn) =>
      step.run(id, async () => {
        try {
          return await fn();
        } catch (error) {
          if (error instanceof AiError && !error.retryable) throw new NonRetriableError(error.message, { cause: error });
          throw error;
        }
      }) as ReturnType<typeof fn>;
    const result = await generateReportPreview(event.data.reportId, steps);
    return { reportId: event.data.reportId, result };
  },
);
