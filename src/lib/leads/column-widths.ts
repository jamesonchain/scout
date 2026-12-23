/**
 * Column widths for the leads table, so it lays out the same every time
 * and nothing wraps: fixed columns get a set width, and the Business,
 * Category and City columns share what is left (Business the most), never
 * dropping below a minimum. When even the minimums don't fit, the table
 * keeps them and scrolls sideways instead.
 */

/** Columns with a set width, in px. */
export const FIXED_WIDTHS: Record<string, number> = {
  select: 40,
  opportunityScore: 204,
  rating: 100,
  reviewCount: 92,
  phone: 160,
  email: 220,
  search: 220,
  createdAt: 92,
};

/** Columns that grow: their minimum in px and their share of the spare width. */
export const FLEX_WIDTHS: Record<string, { min: number; share: number }> = {
  name: { min: 190, share: 5 },
  category: { min: 150, share: 3 },
  city: { min: 116, share: 2 },
};

export type ColumnLayout = {
  /** Width of each visible column, in px. */
  widths: Record<string, number>;
  /** The table's width in px: the space available when it fits, else the sum of minimums. */
  total: number;
  /** Whether the minimums fit in the space available, so nothing scrolls sideways. */
  fits: boolean;
};

const FALLBACK = 120;

export function layoutColumns(visible: string[], available: number | null): ColumnLayout {
  const minimum = (id: string) => FIXED_WIDTHS[id] ?? FLEX_WIDTHS[id]?.min ?? FALLBACK;
  const needed = visible.reduce((sum, id) => sum + minimum(id), 0);
  const fits = available !== null && available >= needed;
  const widths: Record<string, number> = Object.fromEntries(visible.map((id) => [id, minimum(id)]));
  if (!fits) return { widths, total: needed, fits };

  const growing = visible.filter((id) => FLEX_WIDTHS[id]);
  const shares = growing.reduce((sum, id) => sum + FLEX_WIDTHS[id]!.share, 0);
  let spare = available - needed;
  for (const [index, id] of growing.entries()) {
    // The last growing column takes the rounding remainder, so the widths add up exactly.
    const extra = index === growing.length - 1 ? spare : Math.floor(((available - needed) * FLEX_WIDTHS[id]!.share) / shares);
    widths[id] += extra;
    spare -= extra;
  }
  return { widths, total: growing.length > 0 ? available : needed, fits };
}
