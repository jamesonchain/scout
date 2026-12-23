import type { CostProvider } from "@/db/schema/usage-costs";

/**
 * Unit prices for paid external calls, in micro-dollars (1 USD = 1,000,000).
 * Update these when a provider changes pricing; usage_costs keeps the cost
 * that applied at the time of each call.
 */
export const UNIT_COSTS_MICRO_USD = {
  context_dev: {
    // Pay as you go and plan overage: $2 / 1,000 credits. Calls report the
    // credits they used; multiply by this.
    credit: 2_000,
  },
  google_places: {
    // Text Search (New) with phone, website and rating fields bills as
    // "Text Search Enterprise": $35 / 1,000 requests at the first tier.
    // Google's 1,000 free requests a month are not netted off here.
    text_search: 35_000,
  },
  resend: {
    // Resend Pro: $20 / 50,000 emails.
    email: 400,
  },
} as const satisfies Partial<Record<CostProvider, Record<string, number>>>;
