import type { CategoryScores, IssueCategory, IssueSeverity, ReportTheme } from "@/db/schema";
import type { RedesignCopy } from "@/lib/reports/redesign-copy";

/**
 * A snapshot of a real Scout report on a real public business website,
 * written by `pnpm samples:capture`. Images are copied into
 * /public/samples/<slug>/ so the marketing site never reads the database.
 */
export type SampleReport = {
  slug: string;
  /** The search that found the business, as a user would type it. */
  search: { niche: string; location: string };
  business: { name: string; website: string; city: string | null; category: string | null };
  /** Paths Scout read for the findings, homepage first; the homepage alone when missing. */
  pagesChecked?: string[];
  /** ISO date of the scan the report is built from. */
  auditedAt: string;
  opportunityScore: number;
  categoryScores: CategoryScores;
  issueCount: number;
  issues: {
    category: IssueCategory;
    severity: IssueSeverity;
    title: string;
    description: string;
    fix: string;
  }[];
  theme: Omit<ReportTheme, "logoUrl">;
  redesignCopy: RedesignCopy | null;
  /**
   * The outreach drafts Scout wrote for this lead. Bodies hold
   * {{report_link}} where the report URL goes, filled in when shown.
   */
  outreach?: {
    subjects: string[];
    friendly: string;
    direct: string;
    expert: string;
    followUps: [string, string];
  };
  /** Site-relative paths under /samples/<slug>/. */
  images: {
    desktop: string;
    mobile: string | null;
    redesign: string | null;
    logo: string | null;
  };
};
