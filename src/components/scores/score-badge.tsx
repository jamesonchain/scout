import { cn } from "@/lib/utils";
import { clampScore, opportunityTone, qualityTone, type ScoreTone } from "@/lib/score";
import { OPPORTUNITY_LABEL, WEBSITE_HEALTH_LABEL } from "@/lib/scores/website-health";

const toneClasses: Record<ScoreTone, string> = {
  good: "bg-success-subtle text-success",
  fair: "bg-warning-subtle text-warning",
  poor: "bg-danger-subtle text-danger",
};

/**
 * Compact score pill in Geist Mono. `kind="opportunity"` inverts the color
 * scale, because a high Opportunity Score means a weak website.
 */
export function ScoreBadge({
  score,
  kind = "quality",
  className,
}: {
  score: number | null | undefined;
  kind?: "quality" | "opportunity";
  className?: string;
}) {
  if (score == null) {
    return (
      <span
        className={cn(
          "num inline-flex h-5 min-w-8 items-center justify-center rounded-sm bg-muted px-1.5 text-xs text-muted-foreground",
          className,
        )}
        aria-label="Not scanned yet"
      >
        –
      </span>
    );
  }

  const value = clampScore(score);
  const tone = kind === "opportunity" ? opportunityTone(value) : qualityTone(value);

  return (
    <span
      className={cn(
        "num inline-flex h-5 min-w-8 items-center justify-center rounded-sm px-1.5 text-xs font-medium",
        toneClasses[tone],
        className,
      )}
    >
      <span className="sr-only">{kind === "opportunity" ? OPPORTUNITY_LABEL : WEBSITE_HEALTH_LABEL} </span>
      {value}
    </span>
  );
}
