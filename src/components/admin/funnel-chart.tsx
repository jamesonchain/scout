import type { FunnelStep } from "@/lib/admin/funnel";
import { formatNumber } from "@/lib/format";

const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });

/**
 * The conversion funnel as horizontal bars, each scaled to sign ups, with
 * the rate from the step before. The bars are decoration; each step's label
 * and numbers are plain text, so screen readers hear the same funnel.
 */
export function FunnelChart({ steps }: { steps: FunnelStep[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step, index) => (
        <li key={step.key} className="grid grid-cols-1 gap-1.5 sm:grid-cols-[14rem_minmax(0,1fr)_8rem] sm:items-center sm:gap-4">
          <span className="text-sm">{step.label}</span>
          <div className="h-6 overflow-hidden rounded-md bg-muted" aria-hidden="true">
            <div
              className="h-full origin-left rounded-md bg-brand/80"
              style={{ transform: `scaleX(${step.ofSignups})` }}
            />
          </div>
          <span className="flex items-baseline gap-2 text-sm sm:justify-end">
            <span className="num font-medium">{formatNumber(step.count)}</span>
            <span className="num text-xs text-muted-foreground">
              {index === 0 ? "" : `${percent.format(step.ofPrevious)} of previous`}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
