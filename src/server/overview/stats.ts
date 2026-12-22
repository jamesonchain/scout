import "server-only";
import { and, eq, gte, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { deals } from "@/db/schema/deals";
import { leadEvents, type LeadEventType } from "@/db/schema/lead-events";
import { leads } from "@/db/schema/leads";
import { reports } from "@/db/schema/reports";
import { searches } from "@/db/schema/searches";
import type { ActivityCount, ActivitySeries } from "@/lib/activity";

export type OverviewStats = {
  leads: number;
  leadsLast30: number;
  audited: number;
  reportViews: number;
  revenueWonCents: number;
  dealsWon: number;
};

const THIRTY_DAYS_MS = 30 * 86_400_000;

/** Headline numbers for the overview stat cards. */
export async function getOverviewStats(workspaceId: string, now = new Date()): Promise<OverviewStats> {
  const since = new Date(now.getTime() - THIRTY_DAYS_MS);

  const [leadRow, reportRow, dealRow] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        recent: sql<number>`count(*) filter (where ${leads.createdAt} >= ${since})::int`,
        audited: sql<number>`count(${leads.latestScanId})::int`,
      })
      .from(leads)
      .where(and(eq(leads.workspaceId, workspaceId), isNull(leads.archivedAt))),
    db
      .select({ views: sql<number>`coalesce(sum(${reports.viewCount}), 0)::int` })
      .from(reports)
      .where(eq(reports.workspaceId, workspaceId)),
    db
      .select({
        value: sql<number>`coalesce(sum(${deals.valueCents}), 0)::int`,
        count: sql<number>`count(*)::int`,
      })
      .from(deals)
      .where(and(eq(deals.workspaceId, workspaceId), isNotNull(deals.wonAt))),
  ]);

  return {
    leads: leadRow[0]?.total ?? 0,
    leadsLast30: leadRow[0]?.recent ?? 0,
    audited: leadRow[0]?.audited ?? 0,
    reportViews: reportRow[0]?.views ?? 0,
    revenueWonCents: dealRow[0]?.value ?? 0,
    dealsWon: dealRow[0]?.count ?? 0,
  };
}

const EVENT_SERIES: Partial<Record<LeadEventType, ActivitySeries>> = {
  created: "leads",
  scanned: "scans",
  report_viewed: "reportViews",
};

/** Per-day counts for the activity chart, grouped by UTC day. */
export async function getActivityCounts(
  workspaceId: string,
  now = new Date(),
  days = 30,
): Promise<ActivityCount[]> {
  const since = new Date(now.getTime() - days * 86_400_000);
  const searchDay = sql<string>`to_char(${searches.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`;
  const eventDay = sql<string>`to_char(${leadEvents.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`;

  const [searchRows, eventRows] = await Promise.all([
    db
      .select({ day: searchDay, count: sql<number>`count(*)::int` })
      .from(searches)
      .where(and(eq(searches.workspaceId, workspaceId), gte(searches.createdAt, since)))
      .groupBy(searchDay),
    db
      .select({ day: eventDay, type: leadEvents.type, count: sql<number>`count(*)::int` })
      .from(leadEvents)
      .where(
        and(
          eq(leadEvents.workspaceId, workspaceId),
          gte(leadEvents.createdAt, since),
          inArray(leadEvents.type, Object.keys(EVENT_SERIES) as LeadEventType[]),
        ),
      )
      .groupBy(eventDay, leadEvents.type),
  ]);

  return [
    ...searchRows.map((r) => ({ day: r.day, series: "searches" as const, count: r.count })),
    ...eventRows.flatMap((r) => {
      const series = EVENT_SERIES[r.type];
      return series ? [{ day: r.day, series, count: r.count }] : [];
    }),
  ];
}
