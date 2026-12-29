import type { CSSProperties } from "react";
import { clampScore, type ScoreTone } from "@/lib/score";
import { healthLabel, healthTone, WEBSITE_HEALTH_LABEL } from "@/lib/scores/website-health";
import { cn } from "@/lib/utils";

const strokes: Record<ScoreTone, string> = {
  good: "stroke-success",
  fair: "stroke-warning",
  poor: "stroke-danger",
};

/**
 * Website health as a ring: red when low, green when high, with its words
 * ("In good shape", "Needs work", "Needs attention"). Used on the lead page,
 * the prospect's report and the home page demo. `display` draws an in-between
 * number while it counts up; color, words and the spoken value stay on `score`.
 */
export function HealthRing({
  score,
  display,
  size = 144,
  animateIn = false,
  className,
}: {
  score: number;
  display?: number;
  size?: number;
  /** Fill the ring from empty when it first shows (the lead page). */
  animateIn?: boolean;
  className?: string;
}) {
  const value = clampScore(score);
  const drawn = display === undefined ? value : clampScore(display);
  const tone = healthTone(value);
  // Small rings (cards, chips) show only the number; the words stay spoken.
  const compact = size < 96;
  const stroke = size >= 140 ? 10 : compact ? 4 : 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <figure
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - drawn / 100)}
          style={animateIn ? ({ "--ring-empty": circumference } as CSSProperties) : undefined}
          className={cn(
            strokes[tone],
            animateIn && "ring-fill-in",
            display === undefined && "transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none",
          )}
        />
      </svg>
      <figcaption className="absolute inset-0 flex flex-col items-center justify-center">
        {compact ? (
          <span className="num text-sm font-semibold" aria-hidden="true">
            {drawn}
          </span>
        ) : (
          <>
            <span className={cn("num font-semibold tracking-tight", size >= 140 ? "text-4xl" : "text-3xl")} aria-hidden="true">
              {drawn}
              <span className="text-base text-muted-foreground">/100</span>
            </span>
            <span className="text-xs text-muted-foreground" aria-hidden="true">
              {healthLabel(value)}
            </span>
          </>
        )}
        <span className="sr-only">
          {WEBSITE_HEALTH_LABEL} {value} out of 100, {healthLabel(value).toLowerCase()}
        </span>
      </figcaption>
    </figure>
  );
}
