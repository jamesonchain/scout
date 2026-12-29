import type { CategoryScores } from "@/db/schema";
import { CATEGORY_ORDER, SCORE_CATEGORIES } from "@/config/score-categories";
import { clampScore, qualityTone, type ScoreTone } from "@/lib/score";
import { cn } from "@/lib/utils";

const fills: Record<ScoreTone, string> = {
  good: "bg-success",
  fair: "bg-warning",
  poor: "bg-danger",
};

/** One quality bar per scanned category, weakest areas easy to spot. */
export function CategoryBars({ scores }: { scores: CategoryScores }) {
  const categories = CATEGORY_ORDER.filter((c) => typeof scores[c] === "number");
  return (
    <dl className="flex flex-col gap-3">
      {categories.map((category) => {
        const value = clampScore(scores[category] as number);
        return (
          <div key={category} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3 text-sm">
            <dt className="truncate text-muted-foreground" title={SCORE_CATEGORIES[category].description}>
              {SCORE_CATEGORIES[category].label}
            </dt>
            <dd className="contents">
              <div
                className="h-1.5 overflow-hidden rounded-full bg-muted"
                role="meter"
                aria-label={`${SCORE_CATEGORIES[category].label} quality`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={value}
              >
                <div className={cn("fill-in h-full rounded-full", fills[qualityTone(value)])} style={{ width: `${value}%` }} />
              </div>
              <span className="num text-right text-xs">{value}</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
