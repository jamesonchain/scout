"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ScoreBadge } from "@/components/scores/score-badge";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";
import { usePrefersReducedMotion, useSceneActive } from "@/hooks/use-scene-active";
import { cn } from "@/lib/utils";
import { EXAMPLE_SCANS, type ExampleScan } from "./example-scans";
import { CityMap, LeadCard, Pins } from "./scene-parts";

/** How long each city's scan shows, and the pause on all three cards before it starts over. */
const CITY_MS = 2_900;
const HOLD_MS = 1_200;
/** After a visitor picks a city, the loop waits this long before it carries on. */
const USER_PAUSE_MS = 9_000;

// The globe and its land dots load after the first paint, in their own chunk.
const GlobeCanvas = dynamic(() => import("./globe-canvas").then((mod) => mod.GlobeCanvas), {
  ssr: false,
  loading: () => <GlobePoster />,
});

function GlobePoster() {
  return <div className="size-full rounded-full bg-[radial-gradient(circle_at_35%_30%,rgb(39_39_42),rgb(9_9_11))] ring-1 ring-brand/35" />;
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
        <Pins key={`pins-${city}`} seed={city} />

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
