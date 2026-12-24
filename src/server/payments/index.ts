import "server-only";
import { env } from "@/env";
import { isOfflineE2e } from "@/lib/offline-e2e";
import { offlinePayments } from "@/server/e2e/offline-payments";
import { createPolarProvider } from "@/server/payments/polar/provider";
import type { PaymentProvider } from "@/server/payments/types";

export type PaymentsProviderName = "polar" | "lemonsqueezy";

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

/**
 * The payment provider PAYMENTS_PROVIDER picks, or null while billing is
 * not set up. Polar needs POLAR_ACCESS_TOKEN and is sandbox unless
 * POLAR_SERVER is "production". Lemon Squeezy's adapter
 * (createLemonSqueezyProvider) is ready, but its keys are not wired yet,
 * so choosing it turns billing off rather than half on.
 */
export function getPaymentProvider(): PaymentProvider | null {
  if (provider !== undefined) return provider;
  const chosen = paymentsProviderName() === "polar" ? polarProvider() : null;
  // The offline e2e server never calls Polar; see offlinePayments.
  provider = chosen && isOfflineE2e() ? offlinePayments(chosen) : chosen;
  return provider;
}
