"use client";

import { useEffect, useRef } from "react";
import { seasonOnPage, SEASON_KEYS } from "@/lib/season";
import { cn } from "@/lib/utils";

/** Fired on window when the snow toggle changes, so a canvas on the page starts or stops. */
export const SNOW_EVENT = "scout:snow";

type Flake = { x: number; y: number; r: number; speed: number; drift: number; phase: number };

/**
 * Few, slow flakes, drawn 15 times a second at half resolution (soft dots
 * need no more): a light touch that keeps the main thread under 2% busy.
 */
const SCALE = 0.5;
const FLAKES_PER_100K_PX = 3;
const MIN_FLAKES = 10;
const MAX_FLAKES = 40;
const FRAME_MS = 1000 / 15;

function snowAllowed(): boolean {
  if (!seasonOnPage()) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return localStorage.getItem(SEASON_KEYS.snow) !== "off";
  } catch {
    return true;
  }
}

/**
 * Light falling snow behind a section, in season only. One canvas, absolutely
 * placed so it takes no space; it pauses when the tab is hidden or the section
 * is scrolled away, and never runs for people who ask for less motion.
 * The parent needs `relative isolate`.
 */
export function Snowfall({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let flakes: Flake[] = [];
    let frame = 0;
    let last = 0;
    let visible = true;
    let color = "";
    let width = 0;
    let height = 0;

    const readColor = () => {
      color = getComputedStyle(canvas).color;
    };
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      // Half resolution: a quarter of the pixels to paint, and soft dots look the same scaled up.
      canvas.width = Math.ceil(width * SCALE);
      canvas.height = Math.ceil(height * SCALE);
      context.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      const count = Math.min(MAX_FLAKES, Math.max(MIN_FLAKES, Math.round(((width * height) / 100_000) * FLAKES_PER_100K_PX)));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.4 + Math.random() * 1.6,
        speed: 12 + Math.random() * 18,
        drift: 6 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (time - last < FRAME_MS) return;
      const seconds = last ? Math.min(time - last, 100) / 1000 : 0;
      last = time;
      context.clearRect(0, 0, width, height);
      context.fillStyle = color;
      context.beginPath();
      for (const flake of flakes) {
        flake.y += flake.speed * seconds;
        flake.phase += seconds;
        if (flake.y - flake.r > height) {
          flake.y = -flake.r;
          flake.x = Math.random() * width;
        }
        const x = flake.x + Math.sin(flake.phase) * flake.drift;
        context.moveTo(x + flake.r, flake.y);
        context.arc(x, flake.y, flake.r, 0, Math.PI * 2);
      }
      context.fill();
    };

    const start = () => {
      if (frame || !visible || document.hidden || !snowAllowed()) return;
      last = 0;
      frame = requestAnimationFrame(draw);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const update = () => {
      if (visible && !document.hidden && snowAllowed()) start();
      else {
        stop();
        context.clearRect(0, 0, width, height);
      }
    };

    if (!seasonOnPage()) return;
    readColor();
    resize();
    const resizer = new ResizeObserver(() => {
      resize();
    });
    resizer.observe(canvas);
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      update();
    });
    onScreen.observe(canvas);
    // The theme changes the flakes' color.
    const theme = new MutationObserver(readColor);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    document.addEventListener("visibilitychange", update);
    window.addEventListener(SNOW_EVENT, update);
    motion.addEventListener("change", update);
    update();

    return () => {
      stop();
      resizer.disconnect();
      onScreen.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener(SNOW_EVENT, update);
      motion.removeEventListener("change", update);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        "season-only season-snow pointer-events-none absolute inset-0 -z-10 size-full text-zinc-400/50 dark:text-white/60",
        className,
      )}
    />
  );
}
