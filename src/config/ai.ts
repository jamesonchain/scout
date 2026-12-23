/** Model used when AI_MODEL is not set. Cheap and fast enough for copywriting. */
export const DEFAULT_AI_MODEL = "gemini-3.5-flash-lite";

/** Answers when the primary model hits a rate limit or quota, unless AI_FALLBACK_MODEL says otherwise. */
export const DEFAULT_AI_FALLBACK_MODEL = "gemma-4-31b-it";

export type TokenPrice = {
  /** Micro-dollars per 1M input tokens. */
  input: number;
  /** Micro-dollars per 1M output tokens, thinking included. */
  output: number;
};

/**
 * Paid tier, standard prices per 1M tokens (ai.google.dev pricing, Dec 2026).
 * Unknown models fall back to FALLBACK_PRICE so costs are never recorded as 0.
 */
export const AI_TOKEN_PRICES: Record<string, TokenPrice> = {
  "gemini-3.5-flash-lite": { input: 300_000, output: 2_500_000 },
  // Listed as free of charge, with no paid tier price. Recorded at the primary's
  // price until a bill confirms it, so a fallback never makes costs look lower.
  "gemma-4-31b-it": { input: 300_000, output: 2_500_000 },
};

/** Deliberately high so an unpriced model overstates rather than hides cost. */
export const FALLBACK_PRICE: TokenPrice = { input: 2_000_000, output: 12_000_000 };

export type AiUsage = { inputTokens: number; outputTokens: number };

/** Cost of one AI call in micro-dollars, rounded up to a whole micro-dollar. */
export function aiCostMicroUsd(model: string, usage: AiUsage): number {
  const price = AI_TOKEN_PRICES[model] ?? FALLBACK_PRICE;
  const cost = (usage.inputTokens * price.input + usage.outputTokens * price.output) / 1_000_000;
  return Math.ceil(cost);
}

/**
 * Whether a model takes a JSON Schema as a request parameter. Gemini models
 * do; Google documents no structured output for Gemma, so Gemma gets the
 * schema in its instructions and its answer is validated like any other.
 */
export function supportsStructuredOutput(model: string): boolean {
  return !model.toLowerCase().startsWith("gemma-");
}
