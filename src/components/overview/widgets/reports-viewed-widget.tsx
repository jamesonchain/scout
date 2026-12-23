import { Eye } from "lucide-react";
import Link from "next/link";
import { routes } from "@/config/routes";
import { formatNumber, formatRelativeTime } from "@/lib/format";
import type { ReportViewSummary } from "@/server/overview/widgets";
import { WidgetEmpty, WidgetStat } from "./widget-parts";

export function ReportsViewedWidget({ summary, now }: { summary: ReportViewSummary; now: Date }) {
  if (summary.totalViews === 0) {
    return (
      <WidgetEmpty
        icon={Eye}
        text="When prospects open the audit reports you send, it shows here."
        action={{ href: routes.leads, label: "Create a report from a lead" }}
      />
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <WidgetStat
        value={formatNumber(summary.totalViews)}
        hint={
          <>
            <span className="num">{formatNumber(summary.viewedLast30)}</span>{" "}
            {summary.viewedLast30 === 1 ? "report" : "reports"} opened in the last 30 days
          </>
        }
      />
      {summary.latest.length > 0 ? (
        <ul className="-mx-2 flex flex-col">
          {summary.latest.map((report) => (
            <li key={report.reportId}>
              <Link
                href={routes.lead(report.leadId)}
                className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="truncate text-sm">{report.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatRelativeTime(report.lastViewedAt, now)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
