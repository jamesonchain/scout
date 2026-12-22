import { PROVIDER_FEE } from "@/config/billing";

/** Estimated payment provider fee for a charge, in cents. Free orders cost nothing. */
export function estimateProviderFeeCents(amountCents: number, fee: { basisPoints: number; fixedCents: number } = PROVIDER_FEE) {
  if (amountCents <= 0) return 0;
  return Math.round((amountCents * fee.basisPoints) / 10_000) + fee.fixedCents;
}
