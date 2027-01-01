import { Radar } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { ActivityChart } from "@/components/overview/activity-chart";
import { DashboardGrid } from "@/components/overview/dashboard-grid";
import { CreditsLeftWidget } from "@/components/overview/widgets/credits-left-widget";
import { LowCreditsBanner } from "@/components/billing/low-credits-banner";
import { LeadsFoundWidget } from "@/components/overview/widgets/leads-found-widget";
import { NextStepsDueWidget } from "@/components/overview/widgets/next-steps-due-widget";
import { PipelineValueWidget } from "@/components/overview/widgets/pipeline-value-widget";
import { RecentActivityWidget } from "@/components/overview/widgets/recent-activity-widget";
import { ReportsViewedWidget } from "@/components/overview/widgets/reports-viewed-widget";
import { RevenueWonWidget } from "@/components/overview/widgets/revenue-won-widget";
import { TopOpportunitiesWidget } from "@/components/overview/widgets/top-opportunities-widget";
import { Snowfall } from "@/components/seasonal/snowfall";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { planDisplayName } from "@/config/plans";
import { routes } from "@/config/routes";
import type { WidgetId } from "@/config/widgets";
import { buildActivitySeries } from "@/lib/activity";
import { getRequestCreditSummary } from "@/server/credits/ledger";
import { getDashboardLayout } from "@/server/overview/layout";
import { hasWorkspaceSearches } from "@/server/searches/queries";
import { getActivityCounts, getOverviewStats } from "@/server/overview/stats";
import {
  getNextStepsDue,
  getPipelineSummary,
  getRecentActivity,
  getReportViewSummary,
  getTopOpportunities,
} from "@/server/overview/widgets";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Dashboard" };

export default async function OverviewPage() {
  const { user, workspace } = await requireWorkspace();
  const now = new Date();
  const [layout, stats, activity, credits, top, pipeline, due, reportViews, recent, hasSearches] = await Promise.all([
    getDashboardLayout(user.id),
    getOverviewStats(workspace.id, now),
    getActivityCounts(workspace.id, now),
    getRequestCreditSummary(workspace.id),
    getTopOpportunities(workspace.id),
    getPipelineSummary(workspace.id),
    getNextStepsDue(workspace.id, now),
    getReportViewSummary(workspace.id, now),
    getRecentActivity(workspace.id, now),
    hasWorkspaceSearches(workspace.id),
  ]);
  const firstName = user.name?.trim().split(/\s+/)[0];

  const widgets: Record<WidgetId, React.ReactNode> = {
    leads_found: <LeadsFoundWidget leads={stats.leads} leadsLast30={stats.leadsLast30} />,
    revenue_won: <RevenueWonWidget revenueWonCents={stats.revenueWonCents} dealsWon={stats.dealsWon} />,
    pipeline_value: <PipelineValueWidget openDeals={pipeline.openDeals} openValueCents={pipeline.openValueCents} />,
    credits_left: (
      <CreditsLeftWidget balance={credits.balance} granted={credits.granted} planName={planDisplayName(workspace.planId)} />
    ),
    top_opportunities: <TopOpportunitiesWidget leads={top} />,
    next_steps_due: <NextStepsDueWidget deals={due} now={now} />,
    reports_viewed: <ReportsViewedWidget summary={reportViews} now={now} />,
    recent_activity: <RecentActivityWidget items={recent} now={now} />,
    activity_chart: <ActivityChart points={buildActivitySeries(activity, now, 30)} />,
  };

  return (
    <Container className="flex flex-col gap-6 py-6 md:gap-8 md:py-8">
      <div className="relative isolate">
        <Snowfall className="-top-8 -left-4 h-[calc(100%+3rem)] w-[calc(100%+2rem)]" />
        <p className="mb-1 text-2xl font-bold md:hidden">Welcome back, {firstName || "there"}.</p>
        <div className="relative z-10"><PageHeader help="dashboard" title={firstName ? `Welcome back, ${firstName}` : "Dashboard"} description={workspace.name} /></div>
      </div>

      <LowCreditsBanner balance={credits.balance} />

      {stats.leads === 0 && !hasSearches ? (
        <EmptyState
          icon={Radar}
          illustration="search"
          title="Find your first leads"
          festive={{
            title: "Your pipeline's stocking is empty",
            description: "Run your first search. Pick a niche and a place anywhere in the world, and Scout finds the businesses that need you.",
          }}
          description="Pick a niche and a place anywhere in the world. Scout finds local businesses, with or without a website, then audits them so you know who to pitch."
          action={
            <Button asChild variant="brand">
              <Link href={routes.newSearch}>Run your first search</Link>
            </Button>
          }
        />
      ) : null}

      <DashboardGrid initialLayout={layout} widgets={widgets} />
    </Container>
  );
}
