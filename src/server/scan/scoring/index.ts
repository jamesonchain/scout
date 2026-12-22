import type { IssueCategory } from "@/db/schema";
import type { CategoryResult, IssueDraft, ScanInput, ScoreResult } from "../types";
import { scoreAccessibility } from "./accessibility";
import { scoreConversion } from "./conversion";
import { scoreDesign } from "./design";
import { scoreLinks } from "./links";
import { scoreMobile } from "./mobile";
import { scoreSecurity } from "./security";
import { scoreSeo } from "./seo";
import { scoreSpeed } from "./speed";
import { scoreTrust } from "./trust";
import { CATEGORY_WEIGHTS, clampScore, opportunityFromQuality, SEVERITY_ORDER } from "./weights";

const SCORERS: Record<IssueCategory, (input: ScanInput) => CategoryResult> = {
  speed: scoreSpeed,
  mobile: scoreMobile,
  seo: scoreSeo,
  conversion: scoreConversion,
  design: scoreDesign,
  trust: scoreTrust,
  accessibility: scoreAccessibility,
  security: scoreSecurity,
  links: scoreLinks,
};

export class ScoringError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScoringError";
  }
}

/** Most severe first, then by how much the category counts. */
export function sortIssues(issues: IssueDraft[]): IssueDraft[] {
  return [...issues].sort(
    (a, b) =>
      SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) ||
      CATEGORY_WEIGHTS[b.category] - CATEGORY_WEIGHTS[a.category],
  );
}

/**
 * Scores a scanned site. Each category scores quality 0–100; categories
 * without data are left out and the remaining weights rescaled. The
 * Opportunity Score runs the other way from weighted quality, so a weak site
 * is a strong lead. Pure: the same input always gives the same result.
 */
export function scoreScan(input: ScanInput): ScoreResult {
  const categoryScores: ScoreResult["categoryScores"] = {};
  const issues: IssueDraft[] = [];
  let weighted = 0;
  let totalWeight = 0;

  for (const [category, scorer] of Object.entries(SCORERS) as [IssueCategory, (i: ScanInput) => CategoryResult][]) {
    const result = scorer(input);
    issues.push(...result.issues);
    if (result.score === null) continue;
    categoryScores[category] = result.score;
    weighted += result.score * CATEGORY_WEIGHTS[category];
    totalWeight += CATEGORY_WEIGHTS[category];
  }
  if (totalWeight === 0) throw new ScoringError("There was no data to score this site.");

  const qualityScore = clampScore(weighted / totalWeight);
  return {
    opportunityScore: opportunityFromQuality(qualityScore),
    qualityScore,
    categoryScores,
    issues: sortIssues(issues),
  };
}
