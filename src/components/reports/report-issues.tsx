import { SCORE_CATEGORIES, SEVERITY_LABELS } from "@/config/score-categories";
import type { IssueCategory, IssueSeverity } from "@/db/schema";
import { cn } from "@/lib/utils";

const severityClasses: Record<IssueSeverity, string> = {
  critical: "bg-danger text-danger-foreground",
  high: "bg-danger-subtle text-danger",
  medium: "bg-warning-subtle text-warning",
  low: "bg-muted text-muted-foreground",
};

type ReportIssue = {
  id: string;
  category: IssueCategory;
  severity: IssueSeverity;
  title: string;
  description: string;
  fix: string;
};

/** The most important problems found, each with what it costs and how to fix it. */
export function ReportIssues({ issues, accent }: { issues: ReportIssue[]; accent: string }) {
  return (
    <ol className="flex flex-col gap-3">
      {issues.map((issue, index) => (
        <li key={issue.id} className="rounded-[10px] border bg-card p-5">
          <div className="flex items-start gap-4">
            <span className="num mt-0.5 text-sm text-muted-foreground" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn("rounded px-1.5 py-0.5 text-[11px] font-medium", severityClasses[issue.severity])}>
                  {SEVERITY_LABELS[issue.severity]}
                </span>
                <span className="text-xs text-muted-foreground">{SCORE_CATEGORIES[issue.category].label}</span>
              </div>
              <h3 className="font-medium text-balance">{issue.title}</h3>
              <p className="text-sm text-muted-foreground text-pretty">{issue.description}</p>
              <p className="border-l-2 pl-3 text-sm text-pretty" style={{ borderColor: accent }}>
                <span className="font-medium">How to fix it: </span>
                {issue.fix}
              </p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
