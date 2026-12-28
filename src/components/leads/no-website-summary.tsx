import { Check } from "lucide-react";
import { ScoreRing } from "@/components/scores/score-ring";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OPPORTUNITY_LABEL, WEBSITE_HEALTH_LABEL } from "@/lib/scores/website-health";
import { FEW_REVIEWS } from "@/server/scan/scoring/trust";

/**
 * What a lead with no website scores and why: there is nothing to scan, so
 * the score comes from the listing (no website, reviews and rating, and the
 * best contact). Explains the pitch angle instead of a dead end.
 */
export function NoWebsiteSummary({
  score,
  reviewCount,
  hasSocial,
}: {
  score: number | null;
  reviewCount: number | null;
  hasSocial: boolean;
}) {
  const reasons = [
    "No website of its own, so customers who search for it find only the listing",
    typeof reviewCount === "number" && reviewCount < FEW_REVIEWS
      ? reviewCount === 0
        ? "No reviews on its listing yet"
        : `Only ${reviewCount} ${reviewCount === 1 ? "review" : "reviews"} on its listing`
      : null,
    hasSocial ? null : "No social profiles Scout could find",
  ].filter((r): r is string => r !== null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>No website yet</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6 sm:flex-row sm:items-center">
        {score !== null ? (
          <div className="flex shrink-0 flex-col items-center gap-2 self-center">
            <ScoreRing score={score} />
            <p className="text-xs text-muted-foreground">{OPPORTUNITY_LABEL}</p>
          </div>
        ) : null}
        <div className="flex flex-col gap-3 text-sm">
          <p>
            <span className="text-muted-foreground">{WEBSITE_HEALTH_LABEL}:</span>{" "}
            <span className="font-medium">No website</span>
          </p>
          <p className="text-muted-foreground">
            There is nothing to scan, so Scout scored this lead from its public listing: no website, how established
            the business is and how you can reach it. It is one of the strongest openings: you can offer a first
            website, not a redesign.
          </p>
          <ul className="flex flex-col gap-1.5">
            {reasons.map((reason) => (
              <li key={reason} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                {reason}
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
