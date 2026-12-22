import "server-only";
import { env } from "@/env";
import { createPolarProvider } from "@/server/payments/polar/provider";
import type { PaymentProvider } from "@/server/payments/types";

let provider: PaymentProvider | null | undefined;

/**
 * The payment provider, or null while billing is not set up (no
 * POLAR_ACCESS_TOKEN). Sandbox unless POLAR_SERVER is "production".
 */
export function getPaymentProvider(): PaymentProvider | null {
  if (provider !== undefined) return provider;
  provider = env.POLAR_ACCESS_TOKEN
    ? createPolarProvider({
        accessToken: env.POLAR_ACCESS_TOKEN,
        webhookSecret: env.POLAR_WEBHOOK_SECRET,
        environment: env.POLAR_SERVER === "production" ? "production" : "sandbox",
        products: env,
      })
    : null;
  return provider;
}
