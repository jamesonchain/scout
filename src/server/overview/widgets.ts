import "server-only";
import { and, desc, eq, gte, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { businesses, deals, leadEvents, leads, pipelineStages, reports, type LeadEventType } from "@/db/schema";

const DAY_MS = 86_400_000;

export type TopOpportunity = { leadId: string; name: string; domain: string | null; score: number };

/** Leads with the highest Opportunity Score; of two that tie, the one with more reviews. */
export async function getTopOpportunities(workspaceId: string, limit = 5): Promise<TopOpportunity[]> {
  const rows = await db
    .select({ leadId: leads.id, name: businesses.name, domain: businesses.domain, score: leads.opportunityScore })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(and(eq(leads.workspaceId, workspaceId), isNull(leads.archivedAt), isNotNull(leads.opportunityScore)))
    .orderBy(desc(leads.opportunityScore), sql`${businesses.reviewCount} desc nulls last`, desc(leads.createdAt))
    .limit(limit);
  return rows.map((row) => ({ ...row, score: row.score ?? 0 }));
}

export type PipelineSummary = { openDeals: number; openValueCents: number };

/** Open deals and what they are worth together. */
export async function getPipelineSummary(workspaceId: string): Promise<PipelineSummary> {
  const [row] = await db
    .select({
      count: sql<number>`count(*)::int`,
      value: sql<number>`coalesce(sum(${deals.valueCents}), 0)::int`,
    })
    .from(deals)
    .innerJoin(pipelineStages, eq(pipelineStages.id, deals.stageId))
    .where(and(eq(deals.workspaceId, workspaceId), eq(pipelineStages.kind, "open")));
  return { openDeals: row?.count ?? 0, openValueCents: row?.value ?? 0 };
}

export type DueDeal = { dealId: string; leadId: string; title: string; nextStep: string | null; nextStepAt: string };

/** Open deals whose next step is due today or overdue, most overdue first. */
export async function getNextStepsDue(workspaceId: string, now = new Date(), limit = 5): Promise<DueDeal[]> {
  const endOfToday = new Date((Math.floor(now.getTime() / DAY_MS) + 1) * DAY_MS);
  const rows = await db
    .select({
      dealId: deals.id,
      leadId: deals.leadId,
      title: deals.title,
      nextStep: deals.nextStep,
      nextStepAt: deals.nextStepAt,
    })
    .from(deals)
    .innerJoin(pipelineStages, eq(pipelineStages.id, deals.stageId))
    .where(
      and(
        eq(deals.workspaceId, workspaceId),
        eq(pipelineStages.kind, "open"),
        isNotNull(deals.nextStepAt),
        lt(deals.nextStepAt, endOfToday),
      ),
    )
    .orderBy(deals.nextStepAt)
    .limit(limit);
  return rows.map((row) => ({ ...row, nextStepAt: (row.nextStepAt as Date).toISOString() }));
}

export type ReportViewSummary = {
  totalViews: number;
  viewedLast30: number;
  latest: { reportId: string; leadId: string; name: string; viewCount: number; lastViewedAt: string }[];
};

/** Report views overall, reports opened this month and the ones opened most recently. */
export async function getReportViewSummary(workspaceId: string, now = new Date()): Promise<ReportViewSummary> {
  const since = new Date(now.getTime() - 30 * DAY_MS);
  const [[totals], latest] = await Promise.all([
    db
      .select({
        views: sql<number>`coalesce(sum(${reports.viewCount}), 0)::int`,
        recent: sql<number>`count(*) filter (where ${reports.lastViewedAt} >= ${since})::int`,
      })
      .from(reports)
      .where(eq(reports.workspaceId, workspaceId)),
    db
      .select({
        reportId: reports.id,
        leadId: reports.leadId,
        name: businesses.name,
        viewCount: reports.viewCount,
        lastViewedAt: reports.lastViewedAt,
      })
      .from(reports)
      .innerJoin(leads, eq(leads.id, reports.leadId))
      .innerJoin(businesses, eq(businesses.id, leads.businessId))
      .where(and(eq(reports.workspaceId, workspaceId), isNotNull(reports.lastViewedAt)))
      .orderBy(desc(reports.lastViewedAt))
      .limit(3),
  ]);
  return {
    totalViews: totals?.views ?? 0,
    viewedLast30: totals?.recent ?? 0,
    latest: latest.map((row) => ({ ...row, lastViewedAt: (row.lastViewedAt as Date).toISOString() })),
  };
}

/** Timeline events worth seeing on the overview; notes and edits are left out. */
export const ACTIVITY_EVENT_TYPES = [
  "scanned",
  "report_created",
  "report_viewed",
  "stage_changed",
  "proposal_sent",
  "proposal_accepted",
  "deal_won",
] as const satisfies readonly LeadEventType[];

export type ActivityItem = {
  id: string;
  type: (typeof ACTIVITY_EVENT_TYPES)[number];
  leadId: string;
  name: string;
  data: Record<string, unknown> | null;
  createdAt: string;
};

/** The latest things that happened to the workspace's leads. */
export async function getRecentActivity(workspaceId: string, now = new Date(), limit = 8): Promise<ActivityItem[]> {
  const rows = await db
    .select({
      id: leadEvents.id,
      type: leadEvents.type,
      leadId: leadEvents.leadId,
      name: businesses.name,
      data: leadEvents.data,
      createdAt: leadEvents.createdAt,
    })
    .from(leadEvents)
    .innerJoin(leads, eq(leads.id, leadEvents.leadId))
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(
      and(
        eq(leadEvents.workspaceId, workspaceId),
        inArray(leadEvents.type, [...ACTIVITY_EVENT_TYPES]),
        gte(leadEvents.createdAt, new Date(now.getTime() - 90 * DAY_MS)),
      ),
    )
    .orderBy(desc(leadEvents.createdAt))
    .limit(limit);
  return rows.map((row) => ({
    ...row,
    type: row.type as ActivityItem["type"],
    createdAt: row.createdAt.toISOString(),
  }));
}
