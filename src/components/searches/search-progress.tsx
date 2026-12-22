"use client";

import { Check } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { useSearchProgress } from "@/hooks/use-search-progress";
import type { SearchSnapshot } from "@/lib/search-progress";
import { cn } from "@/lib/utils";

/** Discovery stages and the progress value each one starts at (see the pipeline). */
const STAGES = [
  { label: "Locate the area", from: 0 },
  { label: "Read Google Maps listings", from: 20 },
  { label: "Search the web for business sites", from: 45 },
  { label: "Check OpenStreetMap", from: 65 },
  { label: "Remove duplicates and save leads", from: 80 },
] as const;

/** Live progress for a queued or running search. */
export function SearchProgress({ searchId, initial }: { searchId: string; initial: SearchSnapshot }) {
  const snapshot = useSearchProgress(searchId, initial);
  const progress = snapshot.status === "queued" ? 0 : snapshot.progress;
  const message = snapshot.status === "queued" ? "Waiting to start" : (snapshot.message ?? "Working");
  const current = STAGES.findLastIndex((stage) => progress >= stage.from);

  return (
    <section aria-label="Search progress" className="flex flex-col gap-6 rounded-lg border bg-card p-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="flex items-center gap-2 font-medium" aria-live="polite">
            <Spinner className="size-4 text-brand" />
            {message}
          </span>
          <span className="num text-muted-foreground">{progress}%</span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Search progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
            style={{ width: `${Math.max(2, progress)}%` }}
          />
        </div>
      </div>
      <ol className="flex flex-col gap-2.5 text-sm">
        {STAGES.map((stage, index) => {
          const state = index < current ? "done" : index === current ? "active" : "todo";
          return (
            <li
              key={stage.label}
              className={cn("flex items-center gap-2.5", state === "todo" && "text-muted-foreground")}
            >
              <span
                className={cn(
                  "flex size-4 items-center justify-center rounded-full border",
                  state === "done" && "border-success bg-success text-background",
                  state === "active" && "border-brand",
                )}
                aria-hidden="true"
              >
                {state === "done" ? <Check className="size-3" /> : null}
                {state === "active" ? <span className="size-1.5 rounded-full bg-brand" /> : null}
              </span>
              {stage.label}
              <span className="sr-only">{state === "done" ? "(done)" : state === "active" ? "(in progress)" : ""}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
