import { CATEGORY_ORDER, SCORE_CATEGORIES } from "@/config/score-categories";
import type { CategoryScores } from "@/db/schema";
import { clampScore } from "@/lib/score";
import { websiteHealth } from "@/lib/scores/website-health";

/**
 * The scores a report PDF prints: website health (the same number as the
 * lead page and the web report, from the stored bars at render time) and
 * each scored category in report order.
 */
export function reportPdfScores(scores: CategoryScores): { health: number | null; categories: { label: string; value: number }[] } {
  return {
    health: websiteHealth(scores),
    categories: CATEGORY_ORDER.filter((c) => typeof scores[c] === "number").map((c) => ({
      label: SCORE_CATEGORIES[c].label,
      value: clampScore(scores[c] as number),
    })),
  };
}
