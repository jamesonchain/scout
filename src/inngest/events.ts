import { eventType } from "inngest";
import { z } from "zod";

/** A discovery search was created and should run. */
export const searchRequested = eventType("scout/search.requested", {
  schema: z.object({ searchId: z.string(), workspaceId: z.string() }),
});

/** A website scan was queued and should run. workspaceId is who asked, for cost records. */
export const scanRequested = eventType("scout/scan.requested", {
  schema: z.object({ scanId: z.string(), workspaceId: z.string() }),
});

/** A report was created (or its preview retried); write the copy and render the redesign preview. */
export const reportPreviewRequested = eventType("scout/report.preview.requested", {
  schema: z.object({ reportId: z.string(), workspaceId: z.string() }),
});
