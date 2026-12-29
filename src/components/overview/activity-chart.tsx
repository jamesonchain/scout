"use client";

import { Activity } from "lucide-react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { routes } from "@/config/routes";
import {
  ACTIVITY_SERIES,
  type ActivityPoint,
  axisWidth,
  isActivityEmpty,
  peakDay,
  sumSeries,
} from "@/lib/activity";
import { formatNumber } from "@/lib/format";

const chartConfig = {
  searches: { label: "Searches", color: "var(--chart-2)" },
  leads: { label: "Leads added", color: "var(--chart-1)" },
  scans: { label: "Sites audited", color: "var(--chart-3)" },
  reportViews: { label: "Report views", color: "var(--chart-4)" },
} satisfies ChartConfig;

const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const formatDay = (day: string) => dayLabel.format(new Date(`${day}T00:00:00Z`));

/** Stacked daily activity for the last 30 days, with series totals as a legend. */
export function ActivityChart({ points }: { points: ActivityPoint[] }) {
  if (isActivityEmpty(points)) {
    return (
      <EmptyState
        icon={Activity}
        title="No activity in the last 30 days"
        description="Searches, new leads, audits and report views will chart here day by day."
        action={
          <Button asChild variant="outline">
            <Link href={routes.searches}>View searches</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <dl className="flex flex-wrap gap-x-6 gap-y-2">
        {ACTIVITY_SERIES.map((series) => (
          <div key={series} className="flex items-center gap-2 text-xs">
            <span
              className="size-2 rounded-[2px]"
              style={{ background: chartConfig[series].color }}
              aria-hidden="true"
            />
            <dt className="text-muted-foreground">{chartConfig[series].label}</dt>
            <dd className="num font-medium">{formatNumber(sumSeries(points, series))}</dd>
          </div>
        ))}
      </dl>
      <ChartContainer config={chartConfig} className="chart-draw aspect-auto h-56 w-full">
        <BarChart data={points} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={24}
            tickFormatter={formatDay}
            className="num"
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={axisWidth(peakDay(points))}
            tickFormatter={(value: number) => formatNumber(value)}
            className="num"
          />
          <ChartTooltip
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
            content={<ChartTooltipContent labelFormatter={(value) => formatDay(String(value))} />}
          />
          {ACTIVITY_SERIES.map((series, index) => (
            <Bar
              key={series}
              dataKey={series}
              stackId="activity"
              fill={`var(--color-${series})`}
              radius={index === ACTIVITY_SERIES.length - 1 ? [3, 3, 0, 0] : 0}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ChartContainer>
    </div>
  );
}
