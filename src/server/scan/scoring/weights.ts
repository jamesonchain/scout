import type { IssueCategory, IssueSeverity } from "@/db/schema";
import type { IssueDraft } from "../types";

/**
 * How much each category counts toward overall site quality. They sum to
 * 100. Speed, mobile, SEO and conversion lead because they are what a small
 * business loses customers over, and what a freelancer can most easily fix.
 */
export const CATEGORY_WEIGHTS: Record<IssueCategory, number> = {
  speed: 20,
  mobile: 15,
  seo: 15,
  conversion: 15,
  design: 10,
  trust: 10,
  accessibility: 5,
  security: 5,
  links: 5,
};

/** Points a category loses for each issue, by severity. */
export const SEVERITY_PENALTY: Record<IssueSeverity, number> = {
  critical: 50,
  high: 30,
  medium: 15,
  low: 5,
};

export const SEVERITY_ORDER: IssueSeverity[] = ["critical", "high", "medium", "low"];

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** A category with a critical issue is failing, whatever else it gets right. */
export const CRITICAL_CAP = 20;

/** 100 minus the penalty for each issue, never below 0, capped when anything is critical. */
export function penaltyScore(issues: IssueDraft[], extraPenalty = 0): number {
  const penalty = issues.reduce((sum, issue) => sum + SEVERITY_PENALTY[issue.severity], extraPenalty);
  const score = clampScore(100 - penalty);
  return issues.some((issue) => issue.severity === "critical") ? Math.min(score, CRITICAL_CAP) : score;
}

/**
 * Turns weighted site quality into the Opportunity Score. A straight
 * 100 − quality bunches real sites together, because few are perfect and
 * few fail everything; the curve spreads mid-quality sites across the warm
 * band. 100 quality is 0 opportunity, 50 is 66, 0 is 100.
 */
export const OPPORTUNITY_CURVE = 0.6;

export function opportunityFromQuality(quality: number): number {
  return clampScore(100 * Math.pow(1 - clampScore(quality) / 100, OPPORTUNITY_CURVE));
}

/** Averages a Lighthouse category score with Scout's own rule score. */
export function blend(lighthouse: number | null | undefined, rules: number): number {
  return typeof lighthouse === "number" ? clampScore((lighthouse + rules) / 2) : rules;
}

export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
export const megabytes = (bytes: number) => `${(bytes / 1_000_000).toFixed(1)} MB`;
