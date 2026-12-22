import { clampScore, qualityTone, type ScoreTone } from "@/lib/score";
import { cn } from "@/lib/utils";

const strokes: Record<ScoreTone, string> = {
  good: "stroke-success",
  fair: "stroke-warning",
  poor: "stroke-danger",
};

const labels: Record<ScoreTone, string> = {
  good: "In good shape",
  fair: "Needs work",
  poor: "Needs attention",
};

/** The website health score as a ring, for the prospect's report. */
export function HealthRing({ score, size = 144, className }: { score: number; size?: number; className?: string }) {
  const value = clampScore(score);
  const tone = qualityTone(value);
  const stroke = 10;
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
          strokeDashoffset={circumference * (1 - value / 100)}
          className={strokes[tone]}
        />
      </svg>
      <figcaption className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="num text-4xl font-semibold tracking-tight">
          {value}
          <span className="text-base text-muted-foreground">/100</span>
        </span>
        <span className="text-xs text-muted-foreground">{labels[tone]}</span>
        <span className="sr-only">Website health {value} out of 100</span>
      </figcaption>
    </figure>
  );
}
