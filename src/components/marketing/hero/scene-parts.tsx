"use client";

import type { CSSProperties } from "react";
import { ScoreBadge } from "@/components/scores/score-badge";
import { opportunityLabel } from "@/lib/score";
import { healthTone } from "@/lib/scores/website-health";
import { cn } from "@/lib/utils";
import type { ExampleScan } from "./example-scans";

/** Pins dropped per city, and which one is the sample business. */
export const PINS = 8;
export const FOUND_PIN = 5;

/** A small seeded random, so each city's streets and pins look the same on every visit. */
export function seeded(seed: number) {
  let t = seed * 2654435761;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stylised street map: avenues, side streets, a river and a park. Drawn, not map tiles. */
export function CityMap({ seed }: { seed: number }) {
  const rand = seeded(seed + 1);
  const avenues = Array.from({ length: 5 }, (_, i) => {
    const y = 40 + i * 55 + rand() * 20;
    return `M-10 ${y} L410 ${y + (rand() - 0.5) * 60}`;
  });
  const cross = Array.from({ length: 7 }, (_, i) => {
    const x = 20 + i * 58 + rand() * 20;
    return `M${x} -10 L${x + (rand() - 0.5) * 50} 310`;
  });
  const lanes = Array.from({ length: 14 }, () => {
    const x = rand() * 400;
    const y = rand() * 300;
    const horizontal = rand() > 0.5;
    const length = 30 + rand() * 60;
    return horizontal ? `M${x} ${y} h${length}` : `M${x} ${y} v${length}`;
  });
  const riverY = 80 + rand() * 140;
  const river = `M-20 ${riverY} C 90 ${riverY - 70}, 180 ${riverY + 80}, 260 ${riverY - 10} S 380 ${riverY - 60}, 430 ${riverY + 20}`;
  const park = { x: 60 + rand() * 220, y: 30 + rand() * 180 };

  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="scene-fade absolute inset-0 size-full" aria-hidden="true">
      <rect width="400" height="300" fill="rgb(9 9 11)" />
      <rect x={park.x} y={park.y} width="58" height="40" rx="4" fill="rgb(22 101 52 / 0.22)" />
      <path d={river} fill="none" stroke="rgb(37 99 235 / 0.28)" strokeWidth="14" strokeLinecap="round" />
      <g stroke="rgb(63 63 70 / 0.7)" strokeWidth="0.8" fill="none">
        {lanes.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g stroke="rgb(63 63 70 / 0.9)" strokeWidth="1.3" fill="none">
        {cross.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g stroke="rgb(82 82 91 / 0.9)" strokeWidth="2.2" fill="none">
        {avenues.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}

/** Where the pins fall in a city: away from the globe in the top left and the card on the right. */
export function pinSpots(seed: number) {
  const rand = seeded(seed + 7);
  return Array.from({ length: PINS }, () => ({ x: 26 + rand() * 40, y: 22 + rand() * 52 }));
}

export function Ring({ value }: { value: number }) {
  const size = 52;
  const stroke = 5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const tone = healthTone(value);
  const color = tone === "good" ? "stroke-success" : tone === "fair" ? "stroke-warning" : "stroke-danger";
  return (
    <span className="relative inline-flex size-[52px] shrink-0 items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-zinc-800" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className={cn("scene-ring", color)}
          style={{ strokeDasharray: circumference, "--ring-from": circumference, "--ring-to": circumference * (1 - value / 100) } as CSSProperties}
        />
      </svg>
      <span className="scene-count num absolute text-sm font-semibold" style={{ "--count-to": value } as CSSProperties} aria-hidden="true" />
    </span>
  );
}

export function LeadCard({ scan }: { scan: ExampleScan }) {
  return (
    <div className="scene-card flex w-full flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900/90 p-3.5 shadow-2xl shadow-black/50 backdrop-blur-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-zinc-50">{scan.name}</p>
          <p className="truncate text-xs text-zinc-400">
            {scan.category} · {scan.city}
          </p>
        </div>
        <span className="shrink-0 rounded-sm border border-zinc-700 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">Example</span>
      </div>
      <div className="flex items-center gap-3">
        <Ring value={scan.health} />
        <div className="flex flex-col gap-1 text-xs">
          <span className="text-zinc-400">
            Website health <span className="sr-only">{scan.health} out of 100</span>
          </span>
          <span className="flex items-center gap-1.5 text-zinc-300">
            Opportunity <ScoreBadge score={scan.opportunity} kind="opportunity" />
            <span className="text-zinc-400">{opportunityLabel(scan.opportunity)}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/** Pins dropping in one by one; the found one lights up. */
export function Pins({ seed }: { seed: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
      {pinSpots(seed).map((spot, index) => (
        <span
          key={index}
          className={cn("scene-pin absolute", index === FOUND_PIN && "scene-pin-found")}
          style={{ left: `${spot.x}%`, top: `${spot.y}%`, "--pin-delay": `${index * 130}ms` } as CSSProperties}
        />
      ))}
    </div>
  );
}
