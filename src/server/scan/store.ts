import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { brandKits, businesses, issues, leadEvents, leads, scans } from "@/db/schema";
import { DAY_MS, SCAN_CACHE_DAYS } from "@/config/scan";
import { rescoreBusinessLeads } from "@/server/leads/rescore";
import type { ScanOutput } from "./pipeline";

/** What scans.signals holds: everything except PageSpeed, which has its own column. */
export type StoredSignals = Pick<ScanOutput, "html" | "security" | "links" | "finalUrl"> & {
  /** The pages Scout read; missing on scans before it read more than the homepage. */
  pages?: ScanOutput["pages"];
};
export type StoredPageSpeed = Pick<ScanOutput, "mobile" | "desktop">;

/**
 * Saves a finished scan in one transaction: the scan and its issues, the
 * brand kit, contact details the business was missing, and fresh scores on
 * the business's leads, with a "scanned" timeline event on each lead that
 * was waiting for this scan.
 */
export async function saveScanResults(input: { scanId: string; businessId: string; output: ScanOutput }) {
  const { scanId, businessId, output } = input;
  const now = new Date();

  return db.transaction(async (tx) => {
    const signals: StoredSignals = {
      html: output.html,
      security: output.security,
      links: output.links,
      finalUrl: output.finalUrl,
      pages: output.pages,
    };
    const pagespeed: StoredPageSpeed = { mobile: output.mobile, desktop: output.desktop };
    await tx
      .update(scans)
      .set({
        status: "completed",
        url: output.finalUrl,
        opportunityScore: output.score.opportunityScore,
        categoryScores: output.score.categoryScores,
        signals,
        pagespeed,
        screenshotDesktopKey: output.keys.desktop,
        screenshotMobileKey: output.keys.mobile,
        htmlKey: output.keys.html,
        markdownKey: output.keys.markdown,
        error: null,
        completedAt: now,
        expiresAt: new Date(now.getTime() + SCAN_CACHE_DAYS * DAY_MS),
      })
      .where(eq(scans.id, scanId));

    // A retried save must not duplicate issues.
    await tx.delete(issues).where(eq(issues.scanId, scanId));
    if (output.score.issues.length > 0) {
      await tx.insert(issues).values(
        output.score.issues.map((issue, index) => ({
          scanId,
          category: issue.category,
          severity: issue.severity,
          code: issue.code,
          title: issue.title,
          description: issue.description,
          fix: issue.fix,
          evidence: issue.evidence ?? null,
          sortOrder: index,
        })),
      );
    }

    if (output.brand) {
      const [business] = await tx
        .select({ domain: businesses.domain })
        .from(businesses)
        .where(eq(businesses.id, businessId))
        .limit(1);
      const kit = {
        domain: business?.domain ?? new URL(output.finalUrl).hostname,
        title: output.brand.name,
        description: output.brand.description,
        logoUrl: output.brand.logoUrl,
        iconUrl: output.brand.iconUrl,
        colors: output.brand.colors,
        fonts: output.brand.fonts,
        socials: output.brand.socials,
      };
      await tx
        .insert(brandKits)
        .values({ businessId, ...kit })
        .onConflictDoUpdate({ target: brandKits.businessId, set: { ...kit, updatedAt: now } });
    }

    // Fill contact details the listing did not have; never overwrite what is there.
    const phone = output.html?.phoneLinks[0] ?? output.brand?.phone ?? null;
    const email = output.html?.emailLinks[0] ?? output.brand?.email ?? null;
    if (phone || email || output.brand?.address) {
      await tx
        .update(businesses)
        .set({
          phone: sql`coalesce(${businesses.phone}, ${phone})`,
          email: sql`coalesce(${businesses.email}, ${email})`,
          address: sql`coalesce(${businesses.address}, ${output.brand?.address ?? null})`,
        })
        .where(eq(businesses.id, businessId));
    }

    const waiting = await tx
      .select({ id: leads.id, workspaceId: leads.workspaceId })
      .from(leads)
      .where(eq(leads.latestScanId, scanId));
    // The lead's score adds the listing's reviews and the best contact to the website's own score.
    const scores = await rescoreBusinessLeads([businessId], tx);
    const score = waiting.length > 0 ? (scores.get(waiting[0]!.id) ?? null) : null;
    if (waiting.length > 0) {
      await tx.insert(leadEvents).values(
        waiting.map((lead) => ({
          workspaceId: lead.workspaceId,
          leadId: lead.id,
          type: "scanned" as const,
          data: { scanId, opportunityScore: scores.get(lead.id) ?? null, issues: output.score.issues.length },
        })),
      );
    }
    return { leads: waiting.length, waiting, score };
  });
}
