import type { ReportViewData } from "@/components/reports/report-view";
import { routes } from "@/config/routes";
import { TEMPLATE_BY_ID } from "@/config/templates";
import { REPORT_TOP_ISSUES } from "@/config/reports";
import type { SampleReport } from "@/content/samples/types";
import { pickPitchIssues } from "@/lib/outreach/pick-issues";
import { resolveReportTheme, type ResolvedTheme } from "@/lib/reports/theme";
import { absoluteUrl } from "@/lib/seo/absolute-url";
import { fillTemplate } from "@/lib/templates/fill";
import { recommendTemplate } from "@/lib/templates/recommend";
import { websiteHealth } from "@/lib/scores/website-health";
import { templateValues } from "@/lib/templates/variables";

/** A sample as the report view shows it: the same top issues a shared link shows. */
export function sampleReportData(sample: SampleReport): ReportViewData {
  return {
    businessName: sample.business.name,
    scanUrl: sample.business.website,
    website: sample.business.website,
    auditedOn: new Date(sample.auditedAt),
    pagesChecked: sample.pagesChecked ?? ["/"],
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
  /** The first email Scout's templates write for this lead, signed by a placeholder sender. */
  email: { template: string; subject: string; body: string };
};

/** Who signs the demo email: a visible placeholder, never a made up person. */
const DEMO_SENDER = {
  name: "Your name",
  role: null,
  studioName: "Your studio",
  city: null,
  service: null,
  portfolioUrl: null,
  startingPrice: null,
  signature: null,
};

/** The recommended first email for a sample, filled the way a lead page fills it. */
function demoEmail(sample: SampleReport, reportUrl: string): DemoLead["email"] {
  const issues = pickPitchIssues(sample.issues.map((issue, i) => ({ code: `${sample.slug}-${i}`, ...issue })), "web_design");
  const template = TEMPLATE_BY_ID[recommendTemplate("email", { hasWebsite: true, topIssueCategory: issues[0]?.category ?? null, sentOnChannel: 0 })];
  const values = templateValues({
    lead: { name: sample.business.name.split(" - ")[0]!, city: sample.business.city, category: sample.business.category, rating: null, reviewCount: null, hasWebsite: true },
    searchedNiche: sample.search.niche,
    issues,
    health: websiteHealth(sample.categoryScores),
    reportUrl,
    sender: DEMO_SENDER,
    senderAddress: null,
  });
  return {
    template: template.name,
    subject: fillTemplate(template.subject ?? "", values).text,
    body: fillTemplate(template.body, values).text,
  };
}

export function toDemoLead(sample: SampleReport): DemoLead {
  const reportUrl = absoluteUrl(routes.example(sample.slug));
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
    email: demoEmail(sample, reportUrl),
  };
}
