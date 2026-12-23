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

/**
 * Opportunity Score runs the other way: a high score means a weak website,
 * which is a strong lead. Colors follow the site's health, so a high
 * opportunity shows red (the site is in poor shape).
 */
export function opportunityTone(score: number): ScoreTone {
  return qualityTone(100 - clampScore(score));
}

/** An Opportunity Score at or above this is a hot lead. */
export const HOT_LEAD_SCORE = 70;

export function opportunityLabel(score: number): string {
  const s = clampScore(score);
  if (s >= HOT_LEAD_SCORE) return "Hot lead";
  if (s >= 40) return "Warm lead";
  return "Low priority";
}
