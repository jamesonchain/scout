import { formatNumber } from "@/lib/format";

export const ACTIVITY_SERIES = ["searches", "leads", "scans", "reportViews"] as const;
export type ActivitySeries = (typeof ACTIVITY_SERIES)[number];

export type ActivityCount = { day: string; series: ActivitySeries; count: number };
export type ActivityPoint = { day: string } & Record<ActivitySeries, number>;

/** "2026-12-22" for a Date, in UTC. */
export function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Turns sparse per-day counts into one point per day for the last `days`
 * days ending on `end` (inclusive), filling gaps with zeros.
 */
export function buildActivitySeries(rows: ActivityCount[], end: Date, days = 30): ActivityPoint[] {
  const byDay = new Map<string, ActivityPoint>();
  const endUtc = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  for (let i = days - 1; i >= 0; i--) {
    const day = utcDay(new Date(endUtc - i * 86_400_000));
    byDay.set(day, { day, searches: 0, leads: 0, scans: 0, reportViews: 0 });
  }
  for (const row of rows) {
    const point = byDay.get(row.day);
    if (point) point[row.series] += row.count;
  }
  return [...byDay.values()];
}

/** True when every point is zero, so the chart can show its empty state. */
export function isActivityEmpty(points: ActivityPoint[]): boolean {
  return points.every((p) => ACTIVITY_SERIES.every((s) => p[s] === 0));
}

/** Sum of one series across all points. */
export function sumSeries(points: ActivityPoint[], series: ActivitySeries): number {
  return points.reduce((total, p) => total + p[series], 0);
}

/** Tallest stacked bar: every series added up on the busiest day. */
export function peakDay(points: ActivityPoint[]): number {
  return points.reduce((peak, point) => Math.max(peak, ACTIVITY_SERIES.reduce((sum, s) => sum + point[s], 0)), 0);
}

/**
 * Y axis width in pixels that fits the longest tick label. Ticks can round
 * up past the peak (996 shows a 1,000 tick), so it sizes for a little more.
 */
export function axisWidth(peak: number): number {
  return 12 + formatNumber(Math.ceil(Math.max(peak, 1) * 1.25)).length * 8;
}
