import { AiError } from "./types";

/** Why an AI call failed, in terms a user can act on or wait out. */
export type AiFailure = "billing" | "rate_limit" | "unavailable" | "failed";

const BILLING = /billing|free tier|paid tier|payment|quota project/i;

function messages(error: unknown): string {
  const parts: string[] = [];
  for (let e: unknown = error, depth = 0; e && depth < 4; depth++) {
    if (e instanceof Error) {
      parts.push(e.message);
      e = e.cause;
    } else break;
  }
  return parts.join(" | ");
}

/**
 * Billing: Google refused because the account has no paid billing (a 403
 * that says so). Rate limit: 429, after the fallback model was tried too.
 * Unavailable: any other refusal (bad key, blocked model, not configured).
 * Failed: a passing problem (timeout, server error, bad answer).
 */
export function classifyAiFailure(error: unknown): AiFailure {
  if (!(error instanceof AiError)) return "failed";
  if (error.status === 429) return "rate_limit";
  if (error.status === 403 && BILLING.test(messages(error))) return "billing";
  return error.retryable ? "failed" : "unavailable";
}
