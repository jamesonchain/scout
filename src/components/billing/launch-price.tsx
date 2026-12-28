"use client";

import { useEffect, useState } from "react";
import type { LaunchOfferView } from "@/config/launch-offer";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/** setTimeout's longest delay; a deadline further away is checked on the next visit. */
const MAX_TIMER_MS = 2_147_483_647;

/** How long until the offer ends, 0 once it has, or null when it is too far off to wait for. */
export function msUntilOfferEnds(offer: LaunchOfferView, now: number): number | null {
  const left = Date.parse(offer.endsAt) - now;
  return left > MAX_TIMER_MS ? null : Math.max(0, left);
}

/**
 * The launch offer while it lasts. Pages are cached for up to an hour, so
 * the browser also ends the offer the moment the deadline passes, even on a
 * page that has been open since before it.
 */
export function useLaunchOffer(offer: LaunchOfferView | null | undefined): LaunchOfferView | null {
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    if (!offer) return;
    const left = msUntilOfferEnds(offer, Date.now());
    if (left === null) return;
    const timer = window.setTimeout(() => setEnded(true), left);
    return () => window.clearTimeout(timer);
  }, [offer]);
  return offer && !ended ? offer : null;
}

/** "$29" struck through, then "$19", read as "Launch price $19, normally $29". */
export function LaunchPrice({
  offer,
  listPriceCents,
  suffix,
  size = "lg",
}: {
  offer: LaunchOfferView;
  listPriceCents: number;
  suffix: string;
  size?: "lg" | "md";
}) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1" data-testid="launch-price">
      <s className={cn("num text-muted-foreground decoration-1", size === "lg" ? "text-xl" : "text-lg")}>
        <span className="sr-only">Normally </span>
        {formatMoney(listPriceCents)}
      </s>
      <span className={cn("num font-semibold tracking-tight", size === "lg" ? "text-4xl" : "text-3xl")}>
        <span className="sr-only">, launch price </span>
        {formatMoney(offer.priceCents)}
      </span>
      <span className="text-sm text-muted-foreground">{suffix}</span>
    </span>
  );
}

/** The small "Launch price until 20 Jan 2027" tag under the price. */
export function LaunchTag({ offer }: { offer: LaunchOfferView }) {
  return (
    <span className="inline-flex w-fit items-center rounded-full border border-brand/40 bg-brand-subtle px-2 py-0.5 text-xs font-medium text-foreground">
      {offer.label}
    </span>
  );
}
