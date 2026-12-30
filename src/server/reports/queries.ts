import "server-only";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { REPORT_TOP_ISSUES } from "@/config/reports";
import { db } from "@/db";
import { businesses, issues, leads, reports, scans, workspaces } from "@/db/schema";
import { brandingFor } from "@/lib/billing/branding";
import { pagesCheckedFrom } from "@/lib/reports/pages-checked";
import { redesignCopySchema } from "@/lib/reports/redesign-copy";
import { fileUrl } from "@/server/storage";

/** Everything the public report page and PDF need, or null when it does not exist or is private. */
export async function getPublicReport(slug: string) {
  // Only the columns the report shows: a scan's stored page and PageSpeed data can be large.
  const [row] = await db
    .select({
      report: reports,
      business: { name: businesses.name, website: businesses.website, city: businesses.city, category: businesses.category },
      scan: {
        id: scans.id,
        url: scans.url,
        opportunityScore: scans.opportunityScore,
        categoryScores: scans.categoryScores,
        completedAt: scans.completedAt,
        screenshotDesktopKey: scans.screenshotDesktopKey,
        screenshotMobileKey: scans.screenshotMobileKey,
        pagesChecked: sql<unknown>`${scans.signals} -> 'pages' -> 'checked'`,
      },
      workspace: {
        planId: workspaces.planId,
        whiteLabel: workspaces.whiteLabel,
        name: workspaces.name,
        logoUrl: workspaces.logoUrl,
        brandColor: workspaces.brandColor,
      },
    })
    .from(reports)
    .innerJoin(leads, eq(leads.id, reports.leadId))
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .innerJoin(scans, eq(scans.id, reports.scanId))
    .innerJoin(workspaces, eq(workspaces.id, reports.workspaceId))
    .where(and(eq(reports.slug, slug), eq(reports.isPublic, true)))
    .limit(1);
  if (!row) return null;

  const [topIssues, [{ total }]] = await Promise.all([
    db
      .select({
        id: issues.id,
        category: issues.category,
        severity: issues.severity,
        title: issues.title,
        description: issues.description,
        fix: issues.fix,
      })
      .from(issues)
      .where(eq(issues.scanId, row.scan.id))
      .orderBy(asc(issues.sortOrder))
      .limit(REPORT_TOP_ISSUES),
    db.select({ total: count() }).from(issues).where(eq(issues.scanId, row.scan.id)),
  ]);

  const copy = redesignCopySchema.safeParse(row.report.redesignCopy);
  const { report, business, scan, workspace } = row;
  return {
    id: report.id,
    slug: report.slug,
    title: report.title,
    workspaceId: report.workspaceId,
    leadId: report.leadId,
    theme: report.theme,
    // Branding follows the workspace's plan today, not the plan it had when the report was made.
    ...brandingFor(workspace.planId, workspace.whiteLabel),
    createdAt: report.createdAt,
    previewStatus: report.previewStatus,
    redesignImageUrl: fileUrl(report.redesignImageKey),
    redesignCopy: copy.success ? copy.data : null,
    cta: { name: report.ctaName, photoUrl: report.ctaPhotoUrl, bookingUrl: report.ctaBookingUrl },
    agency: { name: workspace.name, logoUrl: workspace.logoUrl, brandColor: workspace.brandColor },
    business: {
      name: business.name,
      website: business.website,
      city: business.city,
      category: business.category,
    },
    scan: {
      url: scan.url,
      opportunityScore: scan.opportunityScore,
      categoryScores: scan.categoryScores ?? {},
      completedAt: scan.completedAt,
      pagesChecked: pagesCheckedFrom({ pages: { checked: scan.pagesChecked } }, scan.url),
      desktopUrl: fileUrl(scan.screenshotDesktopKey),
      mobileUrl: fileUrl(scan.screenshotMobileKey),
    },
    issues: topIssues,
    issueCount: total,
    /** Storage keys, for server-side rendering (PDF) without a round trip over HTTP. */
    files: {
      desktop: scan.screenshotDesktopKey,
      redesign: report.redesignImageKey,
      pdf: report.pdfKey,
    },
  };
}

export type PublicReport = NonNullable<Awaited<ReturnType<typeof getPublicReport>>>;

/** The newest report for a lead, for the lead profile's share panel. */
export async function getLatestLeadReport(workspaceId: string, leadId: string) {
  const report = await db.query.reports.findFirst({
    where: and(eq(reports.workspaceId, workspaceId), eq(reports.leadId, leadId)),
    orderBy: desc(reports.createdAt),
    columns: {
      id: true,
      slug: true,
      scanId: true,
      previewStatus: true,
      viewCount: true,
      firstViewedAt: true,
      lastViewedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return report ?? null;
}

export type LeadReportSummary = NonNullable<Awaited<ReturnType<typeof getLatestLeadReport>>>;
