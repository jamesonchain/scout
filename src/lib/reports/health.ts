import type { CategoryScores } from "@/db/schema";
import { CATEGORY_WEIGHTS } from "@/server/scan/scoring/weights";

/**
 * The site's overall health, 0 to 100, as the prospect sees it on their
 * report: the same weighted quality the Opportunity Score is derived from,
 * so the two always agree. Null when no category was scored.
 */
export function siteHealthScore(scores: CategoryScores): number | null {
  let weighted = 0;
  let total = 0;
  for (const [category, weight] of Object.entries(CATEGORY_WEIGHTS)) {
    const value = scores[category as keyof CategoryScores];
    if (typeof value !== "number") continue;
    weighted += value * weight;
    total += weight;
  }
  return total > 0 ? Math.round(weighted / total) : null;
}
