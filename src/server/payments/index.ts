import "server-only";
import { env } from "@/env";
import { isOfflineE2e } from "@/lib/offline-e2e";
import { offlinePayments } from "@/server/e2e/offline-payments";
import { CREEM_PRODUCT_ENV, PAID_PLAN_IDS, type PaidPlanId } from "@/config/billing";
import { createCreemProvider } from "@/server/payments/creem/provider";
import { createPolarProvider } from "@/server/payments/polar/provider";
import type { PaymentProvider } from "@/server/payments/types";

export type PaymentsProviderName = "polar" | "creem" | "lemonsqueezy";

let provider: PaymentProvider | null | undefined;

/** The provider PAYMENTS_PROVIDER names: Polar when unset. */
export function paymentsProviderName(): PaymentsProviderName {
  return env.PAYMENTS_PROVIDER ?? "polar";
}

function polarProvider(): PaymentProvider | null {
  if (!env.POLAR_ACCESS_TOKEN) return null;
  return createPolarProvider({
    accessToken: env.POLAR_ACCESS_TOKEN,
    webhookSecret: env.POLAR_WEBHOOK_SECRET,
    environment: env.POLAR_SERVER === "production" ? "production" : "sandbox",
    products: env,
  });
}

function creemProvider(): PaymentProvider | null {
  if (!env.CREEM_API_KEY) return null;
  const products: Partial<Record<PaidPlanId, string>> = {};
  for (const planId of PAID_PLAN_IDS) {
    const value = env[CREEM_PRODUCT_ENV[planId]];
    if (value) products[planId] = value;
  }
  return createCreemProvider({ apiKey: env.CREEM_API_KEY, webhookSecret: env.CREEM_WEBHOOK_SECRET, products });
}

/**
 * The payment provider PAYMENTS_PROVIDER picks, or null while billing is
 * not set up. Polar needs POLAR_ACCESS_TOKEN and is sandbox unless
 * POLAR_SERVER is "production". Creem needs CREEM_API_KEY and runs live
 * for a live key. Lemon Squeezy's adapter
 * (createLemonSqueezyProvider) is ready, but its keys are not wired yet,
 * so choosing it turns billing off rather than half on.
 */
export function getPaymentProvider(): PaymentProvider | null {
  if (provider !== undefined) return provider;
  const name = paymentsProviderName();
  const chosen = name === "polar" ? polarProvider() : name === "creem" ? creemProvider() : null;
  // The offline e2e server never calls Polar; see offlinePayments.
  provider = chosen && isOfflineE2e() ? offlinePayments(chosen) : chosen;
  return provider;
}
