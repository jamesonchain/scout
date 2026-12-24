import { ExampleBadge } from "@/components/marketing/example-badge";
import { ProductShot } from "@/components/marketing/product-shot";
import { OpportunityBreakdown } from "@/components/leads/opportunity-breakdown";
import type { GuideVisual as Visual } from "@/content/guide";
import { opportunityParts } from "@/lib/leads/opportunity";

/** A busy, well rated business with a weak site and a shared inbox: the score the formula gives it. */
const EXAMPLE = { siteNeed: 78, rating: 4.7, reviewCount: 180, reach: "email" as const };

/** A guide section's picture: a real screenshot of that part of Scout, or the score breakdown itself. */
export function GuideVisual({ visual, priority }: { visual: Visual; priority?: boolean }) {
  if (visual.kind === "shot") {
    return <ProductShot screen={visual.screen} alt={visual.alt} priority={priority} sizes="(min-width: 1024px) 560px, 100vw" />;
  }
  return (
    <figure className="flex flex-col gap-4 rounded-[10px] border bg-card p-6 shadow-sm">
      <figcaption className="flex items-center justify-between gap-2 text-sm font-medium">
        Opportunity Score
        <ExampleBadge />
      </figcaption>
      <OpportunityBreakdown
        parts={opportunityParts(EXAMPLE)}
        reach={EXAMPLE.reach}
        hasWebsite
        rating={EXAMPLE.rating}
        reviewCount={EXAMPLE.reviewCount}
      />
    </figure>
  );
}
