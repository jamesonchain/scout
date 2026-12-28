import "server-only";
import { cacheLife } from "next/cache";
import { LAUNCH_OFFER, type LaunchOfferView, isLaunchOfferOpen, launchOfferView } from "@/config/launch-offer";
import { env } from "@/env";
import { paymentsProviderName } from "@/server/payments";

/**
 * The discount code checkout applies to `planId`, or null. Only Starter, only
 * before the deadline, only with Creem and only when the code is set, so the
 * $19 never shows without the code that makes checkout charge it.
 */
export function launchDiscountCode(planId: string, now: Date = new Date()): string | null {
  if (planId !== LAUNCH_OFFER.planId || !isLaunchOfferOpen(now)) return null;
  if (paymentsProviderName() !== "creem") return null;
  return env.CREEM_LAUNCH_DISCOUNT_CODE ?? null;
}

/** The launch offer to show now, or null when checkout would not apply it. */
export function currentLaunchOffer(now: Date = new Date()): LaunchOfferView | null {
  return launchDiscountCode(LAUNCH_OFFER.planId, now) ? launchOfferView(now) : null;
}

/**
 * currentLaunchOffer for prerendered pages, refreshed every hour. The cards
 * also hide the offer in the browser the moment the deadline passes, so a
 * page cached just before it never shows $19 after it.
 */
export async function cachedLaunchOffer(): Promise<LaunchOfferView | null> {
  "use cache";
  cacheLife("hours");
  return currentLaunchOffer();
}
