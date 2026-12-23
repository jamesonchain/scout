export type ScoreTone = "good" | "fair" | "poor";

/** Thresholds for website quality scores (0–100, higher is better). */
export const SCORE_THRESHOLDS = { good: 80, fair: 50 } as const;

/** Clamps and rounds any number into a 0–100 integer score. */
export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

/**
 * Maps a quality score to a semantic tone: green (good), amber (fair),
 * red (poor).
 */
export function qualityTone(score: number): ScoreTone {
  const s = clampScore(score);
  if (s >= SCORE_THRESHOLDS.good) return "good";
  if (s >= SCORE_THRESHOLDS.fair) return "fair";
  return "poor";
}

/** An Opportunity Score at or above this is a hot lead. */
export const HOT_LEAD_SCORE = 70;

/** An Opportunity Score at or above this, and below hot, is a warm lead. */
export const WARM_LEAD_SCORE = 40;

/**
 * Opportunity Score runs the other way: a high score means a weak website,
 * which is a strong lead, so it shows red. The colors follow the same bands
 * as the labels: hot leads red, warm leads amber, low priority green.
 */
export function opportunityTone(score: number): ScoreTone {
  const s = clampScore(score);
  if (s >= HOT_LEAD_SCORE) return "poor";
  if (s >= WARM_LEAD_SCORE) return "fair";
  return "good";
}

export function opportunityLabel(score: number): string {
  const s = clampScore(score);
  if (s >= HOT_LEAD_SCORE) return "Hot lead";
  if (s >= WARM_LEAD_SCORE) return "Warm lead";
  return "Low priority";
}
