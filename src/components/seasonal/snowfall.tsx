"use client";

import { useEffect, useRef } from "react";
import { seasonOnPage, SEASON_KEYS } from "@/lib/season";
import { cn } from "@/lib/utils";

/** Fired on window when the snow toggle changes, so a canvas on the page starts or stops. */
export const SNOW_EVENT = "scout:snow";

type Flake = { x: number; y: number; r: number; speed: number; drift: number; phase: number; alpha: number };

/**
 * Few, slow flakes, drawn 15 times a second at half resolution (soft dots
 * need no more): a light touch that keeps the main thread under 2% busy.
 * Each flake is one copy of a glowing dot painted once, so the glow costs
 * nothing per frame.
 */
const SCALE = 0.5;
const FLAKES_PER_100K_PX = 3;
const MIN_FLAKES = 10;
const MAX_FLAKES = 40;
const FRAME_MS = 1000 / 15;
/** The glow reaches this many times a flake's radius. */
const GLOW = 2.4;
const SPRITE_PX = 48;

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
    let sprite: HTMLCanvasElement | null = null;
    let width = 0;
    let height = 0;

    // A bright core in a soft halo, painted once per theme: white on dark
    // pages, a cool silver on light ones, where white would vanish. Every
    // stop shares the core's color, so the edge fades out without darkening.
    const readColor = () => {
      const style = getComputedStyle(canvas);
      const glow = Number.parseFloat(style.getPropertyValue("--snow-glow")) || 0.4;
      sprite = document.createElement("canvas");
      sprite.width = sprite.height = SPRITE_PX;
      const paint = sprite.getContext("2d");
      if (!paint) return;
      paint.fillStyle = style.color;
      paint.fillRect(0, 0, 1, 1);
      const [r, g, b] = paint.getImageData(0, 0, 1, 1).data;
      const rgba = (alpha: number) => `rgba(${r}, ${g}, ${b}, ${alpha})`;
      const half = SPRITE_PX / 2;
      const gradient = paint.createRadialGradient(half, half, 0, half, half, half);
      gradient.addColorStop(0, rgba(1));
      gradient.addColorStop(0.3, rgba(1));
      gradient.addColorStop(0.45, rgba(glow));
      gradient.addColorStop(1, rgba(0));
      paint.clearRect(0, 0, SPRITE_PX, SPRITE_PX);
      paint.fillStyle = gradient;
      paint.fillRect(0, 0, SPRITE_PX, SPRITE_PX);
    };
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      // Half resolution: a quarter of the pixels to paint, and soft dots look the same scaled up.
      canvas.width = Math.ceil(width * SCALE);
      canvas.height = Math.ceil(height * SCALE);
      context.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      const count = Math.min(MAX_FLAKES, Math.max(MIN_FLAKES, Math.round(((width * height) / 100_000) * FLAKES_PER_100K_PX)));
      flakes = Array.from({ length: count }, () => {
        // Mostly small flakes, a few large ones; larger ones fall faster, like they're nearer.
        const r = 1.6 + Math.random() ** 2.2 * 3.4;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r,
          speed: 8 + r * 6 + Math.random() * 8,
          drift: 4 + Math.random() * 12,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.6 + (r / 5) * 0.4,
        };
      });
    };

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (time - last < FRAME_MS) return;
      const seconds = last ? Math.min(time - last, 100) / 1000 : 0;
      last = time;
      context.clearRect(0, 0, width, height);
      if (!sprite) return;
      for (const flake of flakes) {
        const size = flake.r * GLOW * 2;
        flake.y += flake.speed * seconds;
        flake.phase += seconds;
        if (flake.y - size > height) {
          flake.y = -size;
          flake.x = Math.random() * width;
        }
        const x = flake.x + Math.sin(flake.phase) * flake.drift;
        context.globalAlpha = flake.alpha;
        context.drawImage(sprite, x - size / 2, flake.y - size / 2, size, size);
      }
      context.globalAlpha = 1;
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
        "season-only season-snow pointer-events-none absolute inset-0 -z-10 size-full text-slate-400 [--snow-glow:0.4] dark:text-white dark:[--snow-glow:0.4]",
        className,
      )}
    />
  );
}
