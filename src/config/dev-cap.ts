type CapSource = { NODE_ENV?: string; DEV_CREDIT_CAP?: string };

/**
 * The development credit cap: the most businesses one search keeps and the
 * most leads one scan request includes, so a test with live APIs spends few
 * credits. Null (no cap) in production, or when DEV_CREDIT_CAP is not a
 * positive whole number.
 */
export function devCreditCap(source: CapSource = process.env): number | null {
  if (source.NODE_ENV === "production") return null;
  const raw = source.DEV_CREDIT_CAP?.trim();
  if (!raw || !/^\d+$/.test(raw)) return null;
  const cap = Number(raw);
  return cap > 0 ? cap : null;
}

/** The smaller of a limit and the development cap, when one is set. */
export function capForDev(limit: number, source?: CapSource): number {
  const cap = devCreditCap(source);
  return cap === null ? limit : Math.min(limit, cap);
}
