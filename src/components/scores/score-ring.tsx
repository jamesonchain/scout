import { clampScore, opportunityLabel, opportunityTone, type ScoreTone } from "@/lib/score";
import { cn } from "@/lib/utils";

const strokes: Record<ScoreTone, string> = {
  good: "stroke-success",
  fair: "stroke-warning",
  poor: "stroke-danger",
};

/**
 * The Opportunity Score as a ring. Colors follow the website's health, so a
 * hot lead (weak site) shows red. `display` draws an in-between number while
 * the score counts up; color, label and the spoken score stay on `score`.
 */
export function ScoreRing({
  score,
  display,
  size = 112,
  className,
}: {
  score: number;
  display?: number;
  size?: number;
  className?: string;
}) {
  const value = clampScore(score);
  const drawn = display === undefined ? value : clampScore(display);
  const tone = opportunityTone(value);
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <figure className={cn("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }}>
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
          className={cn(
            strokes[tone],
            display === undefined && "transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none",
          )}
        />
      </svg>
      <figcaption className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="num text-3xl font-semibold tracking-tight" aria-hidden="true">
          {drawn}
        </span>
        <span className="text-[11px] text-muted-foreground">{opportunityLabel(value)}</span>
        <span className="sr-only">Opportunity Score {value} out of 100</span>
      </figcaption>
    </figure>
  );
}
