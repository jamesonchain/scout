import type { ReportViewData } from "@/components/reports/report-view";
import { REPORT_TOP_ISSUES } from "@/config/reports";
import type { SampleReport } from "@/content/samples/types";
import { resolveReportTheme, type ResolvedTheme } from "@/lib/reports/theme";

/** A sample as the report view shows it: the same top issues a shared link shows. */
export function sampleReportData(sample: SampleReport): ReportViewData {
  return {
    businessName: sample.business.name,
    scanUrl: sample.business.website,
    website: sample.business.website,
    auditedOn: new Date(sample.auditedAt),
    categoryScores: sample.categoryScores,
    issues: sample.issues.slice(0, REPORT_TOP_ISSUES).map((issue, index) => ({ id: `${sample.slug}-${index}`, ...issue })),
    issueCount: sample.issueCount,
    desktopUrl: sample.images.desktop,
    mobileUrl: sample.images.mobile,
    redesignImageUrl: sample.images.redesign,
    previewStatus: sample.images.redesign ? "ready" : "failed",
  };
}

/** The prospect's brand theme, with the logo served from /public. */
export function sampleTheme(sample: SampleReport): ResolvedTheme {
  return resolveReportTheme({ ...sample.theme, ...(sample.images.logo ? { logoUrl: sample.images.logo } : {}) });
}

/** "December 22, 2026": when the sample was audited. */
export function sampleAuditDate(sample: SampleReport): string {
  return new Date(sample.auditedAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "heiecksupply.com" */
export function sampleHost(sample: SampleReport): string {
  return new URL(sample.business.website).hostname.replace(/^www\./, "");
}
