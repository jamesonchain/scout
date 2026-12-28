"use client";

import { PartyPopper } from "lucide-react";
import { useState } from "react";
import { ConfettiBurst } from "@/components/billing/confetti-burst";
import { DEFAULT_PIPELINE_STAGES } from "@/config/pipeline";

const STAGES = DEFAULT_PIPELINE_STAGES.filter((stage) => ["contacted", "proposal", "won"].includes(stage.key));

/**
 * A deal card that slides from Contacted to Proposal to Won on a loop, and
 * a button that moves it to Won with a burst of confetti. The business is
 * one of Scout's sample reports, labelled Example.
 */
export function PipelineDemo({ business }: { business: string }) {
  const [wins, setWins] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <div className="relative grid grid-cols-3 gap-2" aria-hidden="true">
        {STAGES.map((stage) => (
          <div key={stage.key} className="flex h-24 flex-col gap-1.5 rounded-lg border bg-muted/40 p-2">
            <span className="text-[11px] font-medium text-muted-foreground">{stage.name}</span>
          </div>
        ))}
        <div
          key={wins}
          className={wins ? "demo-deal-won absolute top-8 left-2 w-[calc(33.333%-1.33rem)]" : "demo-deal absolute top-8 left-2 w-[calc(33.333%-1.33rem)]"}
        >
          <div className="rounded-md border bg-card px-2 py-1.5 text-[11px] shadow-sm">
            <p className="truncate font-medium">{business}</p>
            <p className="text-muted-foreground">Example</p>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setWins((n) => n + 1)}
        className="inline-flex w-fit items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:scale-[0.97]"
      >
        <PartyPopper className="size-3.5" aria-hidden="true" /> Move to Won
      </button>
      <p className="sr-only" aria-live="polite">
        {wins ? `${business} moved to Won.` : ""}
      </p>
      {wins ? <ConfettiBurst key={wins} /> : null}
    </div>
  );
}
