/** Largest amount a deal or proposal line can hold: $10,000,000. */
export const MAX_MONEY_CENTS = 1_000_000_000;

/**
 * Parses what a person types into a price field ("1,250", "$1250.5",
 * " 99.99 ") into integer cents. Null for anything that is not a plain
 * non-negative amount with at most two decimals.
 */
export function parseMoneyInput(input: string): number | null {
  const clean = input.trim().replace(/^\$/, "").replace(/,/g, "").trim();
  if (clean === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [whole, fraction = ""] = clean.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents <= MAX_MONEY_CENTS ? cents : null;
}

/** Integer cents → what a price field shows: "1250" or "1250.50". */
export function centsToInput(cents: number): string {
  if (cents % 100 === 0) return String(cents / 100);
  return (cents / 100).toFixed(2);
}

/** Sums line prices in cents. */
export function sumCents(items: { priceCents: number }[]): number {
  return items.reduce((total, item) => total + item.priceCents, 0);
}
