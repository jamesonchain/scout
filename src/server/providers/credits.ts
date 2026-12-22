type WithCredits = { key_metadata?: { credits_consumed?: number | null } | null };

/** Credits a Context.dev call reported, or the documented price when it did not say. */
export function creditsUsed(response: WithCredits, expected: number): number {
  return response.key_metadata?.credits_consumed ?? expected;
}
