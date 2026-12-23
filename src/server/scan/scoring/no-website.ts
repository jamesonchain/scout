import { FEW_REVIEWS } from "./trust";
import { clampScore } from "./weights";

/** Having no website at all is the biggest gap a freelancer can fill. */
export const NO_WEBSITE_BASE = 90;

export type NoWebsiteSignals = {
  reviewCount: number | null;
  /** Whether any social profile is known for the business. */
  hasSocial: boolean;
};

/**
 * The Opportunity Score for a business with no website, set when the lead is
 * found, since there is nothing to scan. It starts high and rises when the
 * business has little else online: few listing reviews, no social profiles.
 */
export function noWebsiteOpportunity({ reviewCount, hasSocial }: NoWebsiteSignals): number {
  let score = NO_WEBSITE_BASE;
  if (typeof reviewCount === "number" && reviewCount < FEW_REVIEWS) score += 5;
  if (!hasSocial) score += 5;
  return clampScore(score);
}
