import type { PlanId } from "./plans";

/**
 * Starter's launch price while Scout is entered in Hackmas, a contest for new
 * products that ends on 20 January 2027. Checkout applies a Creem discount
 * code (CREEM_LAUNCH_DISCOUNT_CODE) that takes the price from $29 to $19.
 * The offer shows only while that code is set and the deadline has not
 * passed, so the price on the page is always the price at checkout.
 */
export const LAUNCH_OFFER = {
  planId: "starter" satisfies PlanId,
  priceCents: 1_900,
  /** The first moment the offer is over: midnight after 20 Jan 2027 in Lagos (WAT, UTC+1, no daylight saving). */
  endsAt: "2027-01-21T00:00:00+01:00",
  /** "Launch price until 20 Jan 2027". */
  until: "20 Jan 2027",
  contest: "Hackmas",
} as const;

/** What the pricing cards need to show the offer; plain data, so it can go to the browser. */
export type LaunchOfferView = {
  planId: typeof LAUNCH_OFFER.planId;
  priceCents: number;
  endsAt: string;
  label: string;
};

/** Whether the launch price still applies at `now`. */
export function isLaunchOfferOpen(now: Date = new Date()): boolean {
  return now.getTime() < Date.parse(LAUNCH_OFFER.endsAt);
}

/** The offer as the pricing cards show it, or null once it has ended. */
export function launchOfferView(now: Date = new Date()): LaunchOfferView | null {
  if (!isLaunchOfferOpen(now)) return null;
  return {
    planId: LAUNCH_OFFER.planId,
    priceCents: LAUNCH_OFFER.priceCents,
    endsAt: LAUNCH_OFFER.endsAt,
    label: `Launch price until ${LAUNCH_OFFER.until}`,
  };
}
