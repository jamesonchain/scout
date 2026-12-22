import type { CategoryScores, IssueSeverity, ReportTheme, ScoreCategory } from "@/db/schema";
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
  /** ISO date of the scan the report is built from. */
  auditedAt: string;
  opportunityScore: number;
  categoryScores: CategoryScores;
  issueCount: number;
  issues: {
    category: ScoreCategory;
    severity: IssueSeverity;
    title: string;
    description: string;
    fix: string;
  }[];
  theme: Omit<ReportTheme, "logoUrl">;
  redesignCopy: RedesignCopy | null;
  /** Site-relative paths under /samples/<slug>/. */
  images: {
    desktop: string;
    mobile: string | null;
    redesign: string | null;
    logo: string | null;
  };
};
