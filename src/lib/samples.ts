import type { ReportViewData } from "@/components/reports/report-view";
import { REPORT_LINK_TOKEN } from "@/config/outreach";
import { routes } from "@/config/routes";
import { REPORT_TOP_ISSUES } from "@/config/reports";
import type { SampleReport } from "@/content/samples/types";
import { resolveReportTheme, type ResolvedTheme } from "@/lib/reports/theme";
import { absoluteUrl } from "@/lib/seo/absolute-url";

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

/** Issues the home page demo lists for a lead. */
export const DEMO_ISSUE_COUNT = 4;

/** Just what the interactive demo needs, so the browser never downloads whole snapshots. */
export type DemoLead = {
  slug: string;
  name: string;
  niche: string;
  city: string;
  host: string;
  opportunityScore: number;
  categoryScores: SampleReport["categoryScores"];
  issueCount: number;
  issues: SampleReport["issues"];
  desktop: string;
  redesign: string | null;
  primary: string;
  reportPath: string;
  email: { subject: string; friendly: string; direct: string; expert: string } | null;
};

export function toDemoLead(sample: SampleReport): DemoLead {
  const reportUrl = absoluteUrl(routes.example(sample.slug));
  const fill = (body: string) => body.replaceAll(REPORT_LINK_TOKEN, reportUrl);
  return {
    slug: sample.slug,
    name: sample.business.name.split(" - ")[0]!,
    niche: sample.search.niche,
    city: sample.business.city ?? sample.search.location,
    host: sampleHost(sample),
    opportunityScore: sample.opportunityScore,
    categoryScores: sample.categoryScores,
    issueCount: sample.issueCount,
    issues: sample.issues.slice(0, DEMO_ISSUE_COUNT),
    desktop: sample.images.desktop,
    redesign: sample.images.redesign,
    primary: sampleTheme(sample).primary,
    reportPath: routes.example(sample.slug),
    email: sample.outreach
      ? {
          subject: sample.outreach.subjects[0] ?? "",
          friendly: fill(sample.outreach.friendly),
          direct: fill(sample.outreach.direct),
          expert: fill(sample.outreach.expert),
        }
      : null,
  };
}
