"use client";

import { useState } from "react";
import { CATEGORY_ORDER, SCORE_CATEGORIES, SEVERITY_LABELS } from "@/config/score-categories";
import type { Issue, IssueCategory, IssueSeverity } from "@/db/schema";
import { cn } from "@/lib/utils";

const severityClasses: Record<IssueSeverity, string> = {
  critical: "bg-danger text-danger-foreground",
  high: "bg-danger-subtle text-danger",
  medium: "bg-warning-subtle text-warning",
  low: "bg-muted text-muted-foreground",
};

type IssueItem = Pick<Issue, "id" | "category" | "severity" | "title" | "description" | "fix">;

/** The scan's issues, most severe first, filterable by category. */
export function IssuesList({ issues }: { issues: IssueItem[] }) {
  const [category, setCategory] = useState<IssueCategory | null>(null);
  const present = CATEGORY_ORDER.filter((c) => issues.some((i) => i.category === c));
  const shown = category ? issues.filter((i) => i.category === category) : issues;

  return (
    <div className="flex flex-col gap-4">
      {present.length > 1 ? (
        <div role="group" aria-label="Filter issues by category" className="flex flex-wrap gap-1.5">
          {[null, ...present].map((c) => (
            <button
              key={c ?? "all"}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className="rounded-md border px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground aria-pressed:border-foreground/20 aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {c ? SCORE_CATEGORIES[c].label : "All"}{" "}
              <span className="num">{c ? issues.filter((i) => i.category === c).length : issues.length}</span>
            </button>
          ))}
        </div>
      ) : null}
      <ol className="flex flex-col divide-y rounded-lg border">
        {shown.map((issue) => (
          <li key={issue.id} className="flex flex-col gap-1.5 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn("rounded-sm px-1.5 py-0.5 text-[11px] font-medium", severityClasses[issue.severity])}>
                {SEVERITY_LABELS[issue.severity]}
              </span>
              <span className="text-xs text-muted-foreground">{SCORE_CATEGORIES[issue.category].label}</span>
            </div>
            <h3 className="font-medium">{issue.title}</h3>
            <p className="text-sm text-muted-foreground">{issue.description}</p>
            <p className="text-sm">
              <span className="font-medium">Fix: </span>
              {issue.fix}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
