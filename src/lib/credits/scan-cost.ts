/**
 * Credits a bulk scan will take: the first scan of a lead unlocks it for one
 * credit, later scans of it are free, and leads with no website are skipped.
 */
export function scanCreditCost(rows: { unlocked: boolean; website: string | null }[]): number {
  return rows.filter((r) => r.website && !r.unlocked).length;
}

/** What a bulk action will cost, said before the user commits to it. */
export function creditCostLabel(credits: number): string {
  if (credits === 0) return "Free: already unlocked";
  return credits === 1 ? "Uses 1 credit" : `Uses ${credits} credits`;
}
