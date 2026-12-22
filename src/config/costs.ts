import type { CostProvider } from "@/db/schema/usage-costs";

/**
 * Unit prices for paid external calls, in micro-dollars (1 USD = 1,000,000).
 * Update these when a provider changes pricing; usage_costs keeps the cost
 * that applied at the time of each call.
 */
export const UNIT_COSTS_MICRO_USD = {
  resend: {
    // Resend Pro: $20 / 50,000 emails.
    email: 400,
  },
} as const satisfies Partial<Record<CostProvider, Record<string, number>>>;
