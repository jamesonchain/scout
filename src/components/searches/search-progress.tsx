"use client";

import { Check } from "lucide-react";
import { CountUp } from "@/components/motion/count-up";
import { Spinner } from "@/components/ui/spinner";
import { useSearchProgress } from "@/hooks/use-search-progress";
import { SEARCH_STEPS, type SearchSnapshot, currentSearchStep, splitFoundCount } from "@/lib/search-progress";
import { cn } from "@/lib/utils";

/** Set when a search finishes while its progress is on screen, so the results can mark the moment. */
export const searchDoneKey = (searchId: string) => `scout:search-done:${searchId}`;

/**
 * Live progress for a queued or running search: the steps the search really
 * runs, a progress bar, and how many businesses it has found so far.
 */
export function SearchProgress({ searchId, initial }: { searchId: string; initial: SearchSnapshot }) {
  const snapshot = useSearchProgress(searchId, initial, (done) => {
    if (done.status !== "completed") return;
    try {
      window.sessionStorage.setItem(searchDoneKey(searchId), String(done.resultCount));
    } catch {
      // Without session storage the results simply show without the moment.
    }
  });
  const progress = snapshot.status === "queued" ? 0 : snapshot.progress;
  const { text, found } = splitFoundCount(snapshot.status === "queued" ? "Waiting to start" : (snapshot.message ?? "Working"));
  const current = snapshot.status === "queued" ? -1 : currentSearchStep(progress);

  return (
    <section aria-label="Search progress" className="flex flex-col gap-6 rounded-lg border bg-card p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex items-center gap-2 text-sm font-medium" aria-live="polite">
            <Spinner className="size-4 text-brand" />
            {text}
          </span>
          <span className="text-xs text-muted-foreground">Results show here as soon as the search finishes.</span>
        </div>
        <div className="flex flex-col items-end" aria-live="polite">
          <span className="num text-3xl font-semibold tracking-tight">
            <CountUp value={found ?? 0} />
          </span>
          <span className="text-xs text-muted-foreground">found so far</span>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <div
          className="h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Search progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          {/* The bar scales rather than resizing, so it animates on the compositor. */}
          <div
            className="h-full origin-left rounded-full bg-brand transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{ transform: `scaleX(${Math.max(2, progress) / 100})` }}
          />
        </div>
        <span className="num self-end text-xs text-muted-foreground">{progress}%</span>
      </div>
      <ol className="flex flex-col gap-2.5 text-sm">
        {SEARCH_STEPS.map((step, index) => {
          const state = index < current ? "done" : index === current ? "active" : "todo";
          return (
            <li key={step.label} className={cn("flex items-center gap-2.5", state === "todo" && "text-muted-foreground")}>
              <span
                className={cn(
                  "flex size-4 items-center justify-center rounded-full border transition-colors duration-200",
                  state === "done" && "border-success bg-success text-background",
                  state === "active" && "border-brand",
                )}
                aria-hidden="true"
              >
                {state === "done" ? <Check className="pop-in size-3" /> : null}
                {state === "active" ? <span className="size-1.5 animate-pulse rounded-full bg-brand motion-reduce:animate-none" /> : null}
              </span>
              {step.label}
              <span className="sr-only">{state === "done" ? "(done)" : state === "active" ? "(in progress)" : ""}</span>
            </li>
          );
        })}
        <li className="flex items-center gap-2.5 text-muted-foreground">
          <span className="flex size-4 items-center justify-center rounded-full border border-dashed" aria-hidden="true" />
          Then: finding contacts for businesses that list none, while you look through the results
        </li>
      </ol>
    </section>
  );
}
