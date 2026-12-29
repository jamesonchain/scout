import { formatNumber } from "@/lib/format";
import { OPPORTUNITY_WEIGHTS, type OpportunityParts, REACH_LABELS, type Reach } from "@/lib/leads/opportunity";
import { opportunityLabel } from "@/lib/score";

function Part({ label, detail, points, max }: { label: string; detail: string; points: number; max: number }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted-foreground">
          <span className="text-foreground">{points}</span> / {max}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="fill-in h-full rounded-full bg-brand" style={{ width: `${(points / max) * 100}%` }} />
      </div>
      <p className="text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

/**
 * Where a lead's Opportunity Score comes from: the website's gap, how
 * established the business is and how well it can be reached. The parts
 * add up to the score shown in the leads table.
 */
export function OpportunityBreakdown({
  parts,
  reach,
  hasWebsite,
  health = null,
  rating,
  reviewCount,
}: {
  parts: OpportunityParts;
  reach: Reach;
  hasWebsite: boolean;
  /** The site's website health, shown as the reason for the website part. */
  health?: number | null;
  rating: number | null;
  reviewCount: number | null;
}) {
  const business =
    reviewCount === null && rating === null
      ? "No rating or reviews on its listing"
      : [rating !== null ? `${rating.toFixed(1)} stars` : null, reviewCount !== null ? `${formatNumber(reviewCount)} ${reviewCount === 1 ? "review" : "reviews"}` : null]
          .filter(Boolean)
          .join(" from ");

  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-baseline gap-2">
        <span className="text-3xl font-semibold tabular-nums">{parts.total}</span>
        <span className="text-sm text-muted-foreground">{opportunityLabel(parts.total)}</span>
      </p>
      <Part
        label="Website"
        detail={
          !hasWebsite
            ? "No website of its own"
            : health !== null
              ? `Website health ${health}/100: the lower it is, the more points`
              : "How much the site needs work, from its scan"
        }
        points={parts.site}
        max={OPPORTUNITY_WEIGHTS.site}
      />
      <Part label="Business" detail={business} points={parts.business} max={OPPORTUNITY_WEIGHTS.business} />
      <Part label="Reach" detail={REACH_LABELS[reach]} points={parts.reach} max={OPPORTUNITY_WEIGHTS.reach} />
    </div>
  );
}
