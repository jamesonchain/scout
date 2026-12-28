import type { CategoryScores } from "@/db/schema";
import { clampScore, qualityTone, type ScoreTone } from "@/lib/score";
import { CATEGORY_WEIGHTS, opportunityFromQuality } from "@/server/scan/scoring/weights";

/**
 * Website health: the one number for how good a business's website is, 0 to
 * 100, higher is better. It is the weighted average of the category bars a
 * scan stores (speed, mobile, search, conversion, design, trust,
 * accessibility, security, links), with categories that weren't scored left
 * out and the other weights rescaled. Every surface (lead page, report, PDF,
 * templates, AI drafts, the scan itself) reads it from here, computed from
 * the stored bars when shown, so they always agree.
 *
 * The Opportunity Score is a different number: how good a lead the business
 * is, higher means it needs help more. Its website part comes from health
 * through websiteNeed, so a site with low health is never a low priority lead.
 */
export const WEBSITE_HEALTH_LABEL = "Website health";

/** What the Opportunity Score is called wherever it is shown next to health. */
export const OPPORTUNITY_LABEL = "Opportunity";

/** Website health from a scan's category bars, or null when nothing was scored. */
export function websiteHealth(scores: CategoryScores | null | undefined): number | null {
  if (!scores) return null;
  let weighted = 0;
  let total = 0;
  for (const [category, weight] of Object.entries(CATEGORY_WEIGHTS)) {
    const value = scores[category as keyof CategoryScores];
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    weighted += clampScore(value) * weight;
    total += weight;
  }
  return total > 0 ? clampScore(weighted / total) : null;
}

/** Red for low health, amber in between, green for high. */
export function healthTone(health: number): ScoreTone {
  return qualityTone(health);
}

const HEALTH_WORDS: Record<ScoreTone, string> = {
  good: "In good shape",
  fair: "Needs work",
  poor: "Needs attention",
};

/** The words under a health number: "In good shape", "Needs work" or "Needs attention". */
export function healthLabel(health: number): string {
  return HEALTH_WORDS[healthTone(health)];
}

/**
 * How much the website needs work, 0 to 100, the website part of the
 * Opportunity Score: 100 health is 0 need, 50 health is 66, 0 health is 100.
 */
export function websiteNeed(health: number): number {
  return opportunityFromQuality(health);
}
