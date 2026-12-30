import "server-only";
import * as Sentry from "@sentry/nextjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { businesses, leads, scans } from "@/db/schema";
import { env } from "@/env";
import { isOfflineE2e } from "@/lib/offline-e2e";
import { inlineSteps } from "@/server/discovery/run";
import type { StepRunner } from "@/server/discovery/pipeline";
import { fixtureScanServices } from "@/server/e2e/fixture-services";
import { getContextDev, recordContextDevCost } from "@/server/providers/context-dev";
import { notifyScanFinished } from "@/server/notifications/triggers/scan-finished";
import { getStorage } from "@/server/storage";
import { fetchHtml } from "./checks/fetch-html";
import { checkLinks } from "./checks/links";
import { fetchRobotsTxt } from "./checks/robots";
import { isPublicHost } from "./checks/public-host";
import { checkSecurity } from "./checks/security";
import { contactLookups } from "@/server/enrichment/lookups";
import { enrichBusiness } from "@/server/enrichment/run";
import { runPageSpeed } from "./pagespeed/client";
import { scrapeHtmlOnly } from "./providers/context-dev";
import { runScanPipeline, ScanError, type ScanDeps } from "./pipeline";
import { failScan, markScanRunning } from "./progress";
import { saveScanResults } from "./store";

/** Shown when a scan fails for a reason that is not the website itself. */
export const GENERIC_SCAN_ERROR = "Something went wrong while scanning this website. Please try again.";

const MOBILE_CATEGORIES = ["performance", "accessibility", "best-practices", "seo"] as const;

/**
 * Runs a queued scan end to end. Safe to call more than once: only the
 * runner that claims the scan does the work. A ScanError fails the scan
 * with its message; other errors are rethrown so the job runner can retry.
 */
export async function runScan(
  scanId: string,
  step: StepRunner,
  options: { workspaceId?: string | null; claimed?: boolean } = {},
): Promise<void> {
  const scan = await step("load-scan", async () => {
    const [row] = await db
      .select({
        businessId: scans.businessId,
        domain: scans.domain,
        url: scans.url,
        status: scans.status,
        rating: businesses.rating,
        reviewCount: businesses.reviewCount,
      })
      .from(scans)
      .innerJoin(businesses, eq(businesses.id, scans.businessId))
      .where(eq(scans.id, scanId))
      .limit(1);
    return row ?? null;
  });
  if (!scan || scan.status === "completed" || scan.status === "failed") return;

  const started = options.claimed
    ? scan.status === "running"
    : await step("mark-running", () => markScanRunning(scanId));
  if (!started) return;

  try {
    const services: Pick<ScanDeps, "contextDev" | "fetchHtml" | "pageSpeed" | "security" | "links" | "isPublicHost"> =
      isOfflineE2e()
        ? await fixtureScanServices()
        : {
            contextDev: getContextDev(),
            fetchHtml: (url) => fetchHtml(url),
            pageSpeed: (url, strategy) =>
              runPageSpeed({
                url,
                strategy,
                categories: strategy === "mobile" ? [...MOBILE_CATEGORIES] : ["performance"],
                apiKey: env.PAGESPEED_API_KEY,
              }),
            security: (host) => checkSecurity(host),
            links: (urls) => checkLinks(urls),
            isPublicHost: (host) => isPublicHost(host),
          };
    const output = await runScanPipeline(
      {
        scanId,
        url: scan.url,
        domain: scan.domain,
        listing: { rating: scan.rating, reviewCount: scan.reviewCount },
      },
      {
        step,
        ...services,
        storage: getStorage(),
        onCost: (operation, credits) =>
          recordContextDevCost({
            operation,
            credits,
            workspaceId: options.workspaceId,
            referenceType: "scan",
            referenceId: scanId,
          }),
        // Offline end to end runs read recordings, so there are no linked pages to read.
        keyPages: isOfflineE2e()
          ? null
          : { fetchRobots: (origin) => fetchRobotsTxt(origin), sleep: (ms) => new Promise((done) => setTimeout(done, ms)) },
        // Brand kits load when someone opens the lead (src/server/brand/load.ts), so bulk scans don't pay for them.
        fetchBrand: false,
        now: () => new Date(),
      },
    );
    for (const warning of output.warnings) {
      Sentry.captureMessage(`Scan check failed: ${warning}`, { level: "warning", tags: { scanId } });
    }
    const saved = await step("save-scan", () => saveScanResults({ scanId, businessId: scan.businessId, output }));
    try {
      await enrichBusiness(
        { businessId: scan.businessId, homepage: { url: output.finalUrl, key: output.keys.html } },
        {
          step,
          fetchHtml: services.fetchHtml,
          scrapeHtml: services.contextDev ? (url) => scrapeHtmlOnly(services.contextDev!, url) : null,
          ...contactLookups(services.contextDev ?? null),
          isPublicHost: services.isPublicHost,
          onCost: (operation, credits) =>
            recordContextDevCost({
              operation,
              credits,
              workspaceId: options.workspaceId,
              referenceType: "scan",
              referenceId: scanId,
            }),
        },
      );
    } catch (error) {
      // Contacts are extra: a scan that found its scores still finishes.
      Sentry.captureException(error, { level: "warning", tags: { area: "enrichment", scanId } });
    }
    await step("notify-scan-finished", async () => {
      // Contacts found just now may have moved the lead's score, so say the score it has now.
      const first = saved.waiting[0];
      const [lead] = first
        ? await db.select({ score: leads.opportunityScore }).from(leads).where(eq(leads.id, first.id)).limit(1)
        : [];
      return notifyScanFinished({
        scanId,
        opportunityScore: lead?.score ?? saved.score,
        issues: output.score.issues.length,
        leads: saved.waiting,
      });
    });
  } catch (error) {
    if (error instanceof ScanError) {
      await step("fail-scan", () => failScan(scanId, error.message));
      return;
    }
    throw error;
  }
}

/** Runs a scan without a job runner, failing it with a generic message on errors. */
export async function runScanInline(
  scanId: string,
  options: { workspaceId?: string | null; claimed?: boolean } = {},
): Promise<void> {
  try {
    await runScan(scanId, inlineSteps, options);
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "scan", scanId } });
    console.error("Scan failed", scanId, error);
    await failScan(scanId, GENERIC_SCAN_ERROR);
  }
}
