"use client";

import { useEffect, useRef } from "react";
import { seasonOnPage, SEASON_KEYS } from "@/lib/season";
import { cn } from "@/lib/utils";

/** Fired on window when the snow toggle changes, so a canvas on the page starts or stops. */
export const SNOW_EVENT = "scout:snow";

type Flake = { x: number; y: number; r: number; speed: number; drift: number; phase: number; alpha: number; sprite: HTMLCanvasElement | null };

/**
 * Few, slow flakes, drawn 12 times a second at half resolution (soft dots
 * need no more): a light touch that keeps the main thread under 2% busy.
 * Each flake is a small glowing dot painted once at its own size and
 * opacity, then copied pixel for pixel each frame: no scaling, no blending
 * settings, so the glow costs nothing per frame.
 */
const SCALE = 0.5;
const FLAKES_PER_100K_PX = 2.5;
const MIN_FLAKES = 10;
const MAX_FLAKES = 32;
const FRAME_MS = 1000 / 12;
/** The glow reaches this many times a flake's radius. */
const GLOW = 2.4;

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
    let paintColor = { rgb: "255, 255, 255", glow: 0.4 };
    let width = 0;
    let height = 0;

    // A bright core in a soft halo: white on dark pages, a cool silver on
    // light ones, where white would vanish. Every stop shares the core's
    // color, so the edge fades out without darkening.
    const paintSprite = (flake: Flake): HTMLCanvasElement | null => {
      const px = Math.max(2, Math.ceil(flake.r * GLOW * 2 * SCALE));
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = px;
      const paint = sprite.getContext("2d");
      if (!paint) return null;
      const { rgb, glow } = paintColor;
      const rgba = (alpha: number) => `rgba(${rgb}, ${alpha * flake.alpha})`;
      const half = px / 2;
      const gradient = paint.createRadialGradient(half, half, 0, half, half, half);
      gradient.addColorStop(0, rgba(1));
      gradient.addColorStop(0.3, rgba(1));
      gradient.addColorStop(0.45, rgba(glow));
      gradient.addColorStop(1, rgba(0));
      paint.fillStyle = gradient;
      paint.fillRect(0, 0, px, px);
      return sprite;
    };
    const readColor = () => {
      const style = getComputedStyle(canvas);
      const probe = document.createElement("canvas").getContext("2d");
      if (!probe) return;
      probe.fillStyle = style.color;
      probe.fillRect(0, 0, 1, 1);
      const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
      paintColor = { rgb: `${r}, ${g}, ${b}`, glow: Number.parseFloat(style.getPropertyValue("--snow-glow")) || 0.4 };
      for (const flake of flakes) flake.sprite = paintSprite(flake);
    };
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      // Half resolution: a quarter of the pixels to paint, and soft dots look the same scaled up.
      canvas.width = Math.ceil(width * SCALE);
      canvas.height = Math.ceil(height * SCALE);
      const count = Math.min(MAX_FLAKES, Math.max(MIN_FLAKES, Math.round(((width * height) / 100_000) * FLAKES_PER_100K_PX)));
      flakes = Array.from({ length: count }, () => {
        // Mostly small flakes, a few large ones; larger ones fall faster, like they're nearer.
        const r = 1.6 + Math.random() ** 2.2 * 3.4;
        const flake: Flake = {
          x: Math.random() * width,
          y: Math.random() * height,
          r,
          speed: 8 + r * 6 + Math.random() * 8,
          drift: 4 + Math.random() * 12,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.6 + (r / 5) * 0.4,
          sprite: null,
        };
        flake.sprite = paintSprite(flake);
        return flake;
      });
    };

    // One wake up per drawn frame: a timer spaces frames out, and each draws
    // in the next animation frame, so the page isn't woken 60 times a second.
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        frame = requestAnimationFrame(draw);
      }, FRAME_MS);
    };
    const draw = (time: number) => {
      schedule();
      const seconds = last ? Math.min(time - last, 200) / 1000 : 0;
      last = time;
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const flake of flakes) {
        const size = flake.r * GLOW * 2;
        flake.y += flake.speed * seconds;
        flake.phase += seconds;
        if (flake.y - size > height) {
          flake.y = -size;
          flake.x = Math.random() * width;
        }
        if (!flake.sprite) continue;
        const x = flake.x + Math.sin(flake.phase) * flake.drift;
        // Whole canvas pixels: a straight copy, with no filtering.
        context.drawImage(flake.sprite, Math.round((x - size / 2) * SCALE), Math.round((flake.y - size / 2) * SCALE));
      }
    };

    const start = () => {
      if (frame || !visible || document.hidden || !snowAllowed()) return;
      last = 0;
      frame = requestAnimationFrame(draw);
    };
    const stop = () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const update = () => {
      if (visible && !document.hidden && snowAllowed()) start();
      else {
        stop();
        context.clearRect(0, 0, canvas.width, canvas.height);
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
        "season-only season-snow pointer-events-none absolute inset-0 -z-10 size-full text-slate-400 [--snow-glow:0.4] dark:text-white dark:[--snow-glow:0.4]",
        className,
      )}
    />
  );
}
