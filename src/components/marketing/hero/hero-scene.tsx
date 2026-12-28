"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { ScoreBadge } from "@/components/scores/score-badge";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";
import { usePrefersReducedMotion, useSceneActive } from "@/hooks/use-scene-active";
import { opportunityLabel } from "@/lib/score";
import { healthTone } from "@/lib/scores/website-health";
import { cn } from "@/lib/utils";
import { EXAMPLE_SCANS, type ExampleScan } from "./example-scans";

/** How long each city's scan shows, and the pause on all three cards before it starts over. */
const CITY_MS = 2_900;
const HOLD_MS = 1_200;
/** After a visitor picks a city, the loop waits this long before it carries on. */
const USER_PAUSE_MS = 9_000;
const PINS = 8;
/** The pin that is the sample business. */
const FOUND_PIN = 5;

// The globe and its land dots load after the first paint, in their own chunk.
const GlobeCanvas = dynamic(() => import("./globe-canvas").then((mod) => mod.GlobeCanvas), {
  ssr: false,
  loading: () => <GlobePoster />,
});

function GlobePoster() {
  return <div className="size-full rounded-full bg-[radial-gradient(circle_at_35%_30%,rgb(39_39_42),rgb(9_9_11))] ring-1 ring-brand/35" />;
}

/** A small seeded random, so each city's streets and pins look the same on every visit. */
function seeded(seed: number) {
  let t = seed * 2654435761;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stylised street map: avenues, side streets, a river and a park. Drawn, not map tiles. */
function CityMap({ seed }: { seed: number }) {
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
function pinSpots(seed: number) {
  const rand = seeded(seed + 7);
  return Array.from({ length: PINS }, () => ({ x: 26 + rand() * 40, y: 22 + rand() * 52 }));
}

function Ring({ value }: { value: number }) {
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

function LeadCard({ scan }: { scan: ExampleScan }) {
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

function DockChip({ scan }: { scan: ExampleScan }) {
  return (
    <li className="scene-dock flex min-w-0 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/90 px-2.5 py-1.5 text-xs">
      <span className="truncate text-zinc-200">{scan.name}</span>
      <span className="text-zinc-400">
        health <span className="num text-zinc-200">{scan.health}</span>
      </span>
      <ScoreBadge score={scan.opportunity} kind="opportunity" />
    </li>
  );
}

/**
 * The home page's first picture of Scout at work: a globe and a city map
 * where businesses drop in as pins, then the one worth pitching flies out
 * as a card with its website health and Opportunity Score. It goes through
 * the three cities of Scout's real sample reports, about 10 seconds a loop,
 * and stops whenever it is off screen. Drag the globe or pick a city to
 * jump. With reduced motion it shows the finished state and changes only
 * when a city is picked.
 */
export function HeroScene() {
  const root = useRef<HTMLDivElement>(null);
  const active = useSceneActive(root);
  const reduced = usePrefersReducedMotion();
  const [city, setCity] = useState(0);
  const [docked, setDocked] = useState(0);
  const [pausedUntil, setPausedUntil] = useState(0);
  const [globeReady, setGlobeReady] = useState(false);
  const [announce, setAnnounce] = useState("");
  // The scene's CSS runs from the first paint, before any script. It pauses
  // only once it has been seen and then leaves the screen.
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (active && !seen) {
      const timer = window.setTimeout(() => setSeen(true), 0);
      return () => window.clearTimeout(timer);
    }
  }, [active, seen]);
  const scans = EXAMPLE_SCANS;
  const scan = scans[city]!;
  const playing = active && !reduced;

  // The globe's code waits until the page is idle.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setGlobeReady(true));
    return () => cancel(id);
  }, []);

  // The loop: each city, then a pause on all three cards, then again.
  useEffect(() => {
    if (!playing) return;
    const wait = Math.max(pausedUntil - Date.now(), 0);
    const allDocked = docked >= scans.length;
    const timer = window.setTimeout(
      () => {
        if (allDocked) {
          setDocked(0);
          setCity(0);
        } else if (city === scans.length - 1 && docked === city) {
          setDocked(scans.length);
        } else {
          setDocked(city + 1);
          setCity((city + 1) % scans.length);
        }
      },
      wait + (allDocked ? HOLD_MS : CITY_MS),
    );
    return () => window.clearTimeout(timer);
  }, [playing, city, docked, pausedUntil, scans.length]);

  function pick(index: number) {
    setCity(index);
    setDocked(index);
    setPausedUntil(Date.now() + USER_PAUSE_MS);
    setAnnounce(`Example scan: ${scans[index]!.search}. Found ${scans[index]!.name}.`);
  }

  const pins = pinSpots(city);
  const shownDocked = reduced ? scans.length : docked;

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={root}
        data-paused={seen && !active ? "" : undefined}
        className="scene relative isolate aspect-[4/5] w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 text-left text-zinc-50 shadow-2xl shadow-zinc-950/20 sm:aspect-[16/10] lg:aspect-[16/9]"
      >
        <CityMap key={`map-${city}`} seed={city} />

        {/* Pins drop in one by one, then the business worth pitching lights up. */}
        <div key={`pins-${city}`} className="absolute inset-0" aria-hidden="true">
          {pins.map((spot, index) => (
            <span
              key={index}
              className={cn("scene-pin absolute", index === FOUND_PIN && "scene-pin-found")}
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, "--pin-delay": `${index * 130}ms` } as CSSProperties}
            />
          ))}
        </div>

        <div className="absolute top-3 left-3 flex flex-col items-start gap-2">
          <div className="size-28 sm:size-36 lg:size-44">
            {globeReady ? (
              <GlobeCanvas
                cities={scans.map((s) => ({ lat: s.lat, lng: s.lng, label: s.city }))}
                focus={city}
                playing={playing}
                reduced={reduced}
                onPick={pick}
                className="size-full cursor-grab active:cursor-grabbing"
              />
            ) : (
              <GlobePoster />
            )}
          </div>
          <div role="group" aria-label="Example cities" className="flex gap-1">
            {scans.map((s, index) => (
              <button
                key={s.slug}
                type="button"
                onClick={() => pick(index)}
                aria-pressed={index === city}
                className={cn(
                  "min-h-6 rounded-full border px-2 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none",
                  index === city ? "border-brand/60 bg-brand/15 text-zinc-50" : "border-zinc-700 bg-zinc-900/80 text-zinc-300 hover:text-zinc-50",
                )}
              >
                {s.city}
              </button>
            ))}
          </div>
        </div>

        <div className="absolute top-3 right-3 w-[min(17rem,calc(100%-1.5rem))] max-sm:top-auto max-sm:bottom-14">
          <LeadCard key={`card-${city}`} scan={scan} />
        </div>

        <ul aria-label="Leads found so far" className="absolute right-3 bottom-3 left-3 flex flex-wrap gap-1.5 max-sm:hidden">
          {scans.slice(0, shownDocked).map((s) => (
            <DockChip key={s.slug} scan={s} />
          ))}
        </ul>

        <p className="absolute bottom-3 left-3 rounded-md bg-zinc-950/70 px-2 py-1 text-[11px] text-zinc-300 sm:hidden">
          Example scan · {scan.search}
        </p>
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>
      </div>
      <p className="text-center text-xs text-muted-foreground max-sm:hidden">
        Example scan: {scan.search}. Real sample reports, real scores.{" "}
        <Link href={routes.signup} className="inline-flex items-center gap-0.5 font-medium text-foreground underline-offset-4 hover:underline">
          Get your {getPlan("trial").credits} free leads <ArrowRight className="size-3" aria-hidden="true" />
        </Link>
      </p>
    </div>
  );
}
