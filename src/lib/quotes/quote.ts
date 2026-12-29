import { QUOTE_RANGE_SPREAD } from "@/config/quote";
import type { QuoteCurrency } from "./currency";
import type { ServiceId } from "@/config/onboarding";
import type { QuoteLine, SuggestedScope } from "./scope";

/** A line item a workspace saved to reuse. */
export type SavedService = { id: string; title: string; description: string; hours: number; priceCents: number | null };

export type QuoteContext = {
  lead: { id: string; name: string; domain: string | null };
  scope: SuggestedScope;
  pricing: SenderPricing;
  services: SavedService[];
  /** Proposals are a Pro and Agency feature; the quote itself is for everyone. */
  proposalsAllowed: boolean;
  service: ServiceId | null;
};

/** What a person charges, as the quote builder prices with it. */
export type SenderPricing = {
  hourlyRateCents: number | null;
  currency: QuoteCurrency;
  /** True when the currency was saved, false when it comes from the workspace's country. */
  currencySaved: boolean;
  minimumPriceCents: number | null;
};

export type PricedLine = QuoteLine & {
  /** What the line costs: its fixed price, or hours × rate. */
  amountCents: number;
};

export type PricedQuote = {
  lines: PricedLine[];
  hours: number;
  /** The lines added up. */
  subtotalCents: number;
  /** The subtotal, or the minimum project price when that is higher. */
  totalCents: number;
  minimumApplied: boolean;
  /** The suggested range around the total, in whole units of the currency. */
  lowCents: number;
  highCents: number;
};

/** A line's price: its fixed price, or its hours at the rate, to the minor unit. */
export function lineAmount(line: Pick<QuoteLine, "hours" | "priceCents">, rateCents: number): number {
  if (line.priceCents !== null) return Math.max(0, Math.round(line.priceCents));
  return Math.max(0, Math.round(line.hours * rateCents));
}

/** Rounds minor units to whole units of the currency: 123456 → 123500. */
const wholeUnits = (cents: number) => Math.round(cents / 100) * 100;

/**
 * Prices a quote: hours × rate on each line (or the line's own price), a
 * total raised to the minimum project price when it falls short, and a
 * range of ±20% around it that never drops below the minimum.
 */
export function priceQuote(
  lines: QuoteLine[],
  options: { rateCents: number; minimumCents?: number | null; spread?: number },
): PricedQuote {
  const rate = Math.max(0, Math.round(options.rateCents));
  const priced = lines.map((line) => ({ ...line, amountCents: lineAmount(line, rate) }));
  const subtotal = priced.reduce((sum, line) => sum + line.amountCents, 0);
  const minimum = Math.max(0, options.minimumCents ?? 0);
  const total = Math.max(subtotal, minimum);
  const spread = options.spread ?? QUOTE_RANGE_SPREAD;
  return {
    lines: priced,
    hours: priced.reduce((sum, line) => sum + (line.priceCents === null ? line.hours : 0), 0),
    subtotalCents: subtotal,
    totalCents: total,
    minimumApplied: minimum > subtotal,
    lowCents: Math.max(wholeUnits(total * (1 - spread)), minimum),
    highCents: wholeUnits(total * (1 + spread)),
  };
}
