import { eventType } from "inngest";
import { z } from "zod";

/**
 * A discovery search was created, or asked for its next page, and should run.
 * page is the tiles already searched, as text, so each page is its own job.
 */
export const searchRequested = eventType("scout/search.requested", {
  schema: z.object({ searchId: z.string(), workspaceId: z.string(), page: z.string() }),
});

/** A website scan was queued and should run. workspaceId is who asked, for cost records. */
export const scanRequested = eventType("scout/scan.requested", {
  schema: z.object({ scanId: z.string(), workspaceId: z.string() }),
});

/**
 * A lead was scanned from the 14 day cache, so no scan job ran: find the
 * business's public contacts from that scan's stored home page.
 */
export const contactsRequested = eventType("scout/contacts.requested", {
  schema: z.object({ scanId: z.string(), workspaceId: z.string() }),
});

/** A report was created (or its preview retried); write the copy and render the redesign preview. */
export const reportPreviewRequested = eventType("scout/report.preview.requested", {
  schema: z.object({ reportId: z.string(), workspaceId: z.string() }),
});
