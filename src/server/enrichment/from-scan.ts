import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { scans } from "@/db/schema";
import type { StepRunner } from "@/server/discovery/pipeline";
import { getContextDev, recordContextDevCost } from "@/server/providers/context-dev";
import { fetchHtml } from "@/server/scan/checks/fetch-html";
import { isPublicHost } from "@/server/scan/checks/public-host";
import { scrapeHtmlOnly } from "@/server/scan/providers/context-dev";
import { isOfflineE2e } from "@/lib/offline-e2e";
import { contactLookups } from "./lookups";
import { enrichBusiness } from "./run";

/**
 * Finds contacts for the business behind a finished scan, from the home
 * page that scan stored. Used when a lead reuses a cached scan, so no scan
 * job ran to do it. Skipped inside enrichBusiness when contacts are fresh.
 */
export async function enrichFromScan(
  scanId: string,
  step: StepRunner,
  options: { workspaceId?: string | null } = {},
): Promise<{ contacts: number } | null> {
  const scan = await step("contacts-scan", async () => {
    const [row] = await db
      .select({ businessId: scans.businessId, url: scans.url, htmlKey: scans.htmlKey })
      .from(scans)
      .where(and(eq(scans.id, scanId), eq(scans.status, "completed")))
      .limit(1);
    return row ?? null;
  });
  if (!scan) return null;

  const contextDev = getContextDev();
  return enrichBusiness(
    { businessId: scan.businessId, homepage: { url: scan.url, key: scan.htmlKey } },
    {
      step,
      fetchHtml: (url) => fetchHtml(url),
      scrapeHtml: contextDev ? (url) => scrapeHtmlOnly(contextDev, url) : null,
      ...contactLookups(contextDev),
      isPublicHost: (host) => isPublicHost(host),
      onCost: (operation, credits) =>
        recordContextDevCost({ operation, credits, workspaceId: options.workspaceId, referenceType: "scan", referenceId: scanId }),
    },
  );
}

/**
 * Runs the contact waterfall for a business no scan has read, such as one
 * with no website: its listing, its home page if it has one, then its Maps
 * listing and directory listings. Costs are recorded against the lead.
 * Skipped inside enrichBusiness when contacts are fresh.
 */
export async function checkBusinessContacts(
  businessId: string,
  step: StepRunner,
  options: { workspaceId?: string | null; leadId?: string } = {},
): Promise<{ contacts: number; reachable: boolean } | null> {
  // The offline e2e build makes no live calls.
  if (isOfflineE2e()) return null;
  const contextDev = getContextDev();
  return enrichBusiness(
    { businessId, homepage: null },
    {
      step,
      fetchHtml: (url) => fetchHtml(url),
      scrapeHtml: contextDev ? (url) => scrapeHtmlOnly(contextDev, url) : null,
      ...contactLookups(contextDev),
      isPublicHost: (host) => isPublicHost(host),
      onCost: (operation, credits) =>
        recordContextDevCost({
          operation,
          credits,
          workspaceId: options.workspaceId,
          ...(options.leadId ? { referenceType: "lead", referenceId: options.leadId } : {}),
        }),
    },
  );
}
