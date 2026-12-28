"use client";

import { useEffect, useRef } from "react";
import { LAND_DOTS } from "./land-dots";

export type GlobeCity = { lat: number; lng: number; label: string };

const RAD = Math.PI / 180;
/** Degrees the globe drifts per second when nobody is dragging it. */
const DRIFT = 6;
/** How far (px) a pointer may move and still count as a click on a city. */
const CLICK_SLOP = 5;

// Land dots in radians, read once.
const DOT_LAT = new Float32Array(LAND_DOTS.length / 2);
const DOT_LNG = new Float32Array(LAND_DOTS.length / 2);
for (let i = 0; i < DOT_LAT.length; i++) {
  DOT_LAT[i] = (LAND_DOTS[i * 2]! / 10) * RAD;
  DOT_LNG[i] = (LAND_DOTS[i * 2 + 1]! / 10) * RAD;
}

/** Shortest signed turn from a to b, in degrees. */
const turn = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;

/** Phones and small laptops get fewer frames and a 1x canvas. */
function isLowEnd(): boolean {
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return cores <= 4 || memory <= 4;
}

/**
 * A dotted globe drawn on a 2D canvas: drag it sideways to spin it, click a
 * city to pick it. It turns to the city in `focus`, drifts slowly while
 * `playing`, and draws nothing at all while off screen. With reduced motion
 * it only redraws when dragged or when the focus changes, and jumps there.
 */
export function GlobeCanvas({
  cities,
  focus,
  playing,
  reduced,
  onPick,
  className,
}: {
  cities: readonly GlobeCity[];
  focus: number;
  playing: boolean;
  reduced: boolean;
  onPick: (index: number) => void;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const view = useRef({ lambda: 0, phi: 30, target: 0, phiTarget: 30, dragging: false, moved: 0, lastX: 0, lastY: 0, startX: 0, startY: 0 });
  const draw = useRef<() => void>(() => undefined);
  const props = useRef({ cities, focus, onPick });
  useEffect(() => {
    props.current = { cities, focus, onPick };
    draw.current();
  }, [cities, focus, onPick]);

  // Turn to the focused city.
  useEffect(() => {
    const city = cities[focus];
    if (!city) return;
    const v = view.current;
    v.target = v.lambda + turn(v.lambda, -city.lng);
    // Tilt so the city sits a little above the middle, where it reads best.
    v.phiTarget = Math.max(-45, Math.min(45, city.lat * 0.75));
    if (reduced) {
      v.lambda = v.target;
      v.phi = v.phiTarget;
      draw.current();
    }
  }, [cities, focus, reduced]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const lowEnd = isLowEnd();
    const dpr = lowEnd ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    let size = 0;

    const resize = () => {
      size = canvas.clientWidth;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      draw.current();
    };

    draw.current = () => {
      if (!size) return;
      const { lambda, phi } = view.current;
      const r = size / 2 - 2;
      const c = size / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      // The sphere, lit from the top left.
      const shade = ctx.createRadialGradient(c - r * 0.35, c - r * 0.4, r * 0.1, c, c, r);
      shade.addColorStop(0, "rgb(39 39 42)");
      shade.addColorStop(1, "rgb(9 9 11)");
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgb(249 115 22 / 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const l0 = lambda * RAD;
      const p0 = phi * RAD;
      const sinP0 = Math.sin(p0);
      const cosP0 = Math.cos(p0);
      const dot = Math.max(1.1, size / 170);
      // Three brightness bands, one fill each: near the rim is dimmer.
      const bands: Path2D[] = [new Path2D(), new Path2D(), new Path2D()];
      for (let i = 0; i < DOT_LAT.length; i++) {
        const lat = DOT_LAT[i]!;
        const lng = DOT_LNG[i]! + l0;
        const cosLat = Math.cos(lat);
        const depth = sinP0 * Math.sin(lat) + cosP0 * cosLat * Math.cos(lng);
        if (depth <= 0) continue;
        const x = c + r * cosLat * Math.sin(lng);
        const y = c - r * (cosP0 * Math.sin(lat) - sinP0 * cosLat * Math.cos(lng));
        bands[depth > 0.6 ? 2 : depth > 0.3 ? 1 : 0]!.rect(x - dot / 2, y - dot / 2, dot, dot);
      }
      ctx.fillStyle = "rgb(161 161 170 / 0.35)";
      ctx.fill(bands[0]!);
      ctx.fillStyle = "rgb(212 212 216 / 0.6)";
      ctx.fill(bands[1]!);
      ctx.fillStyle = "rgb(244 244 245 / 0.85)";
      ctx.fill(bands[2]!);

      // Cities: Scout orange, the focused one ringed.
      const { cities: list, focus: active } = props.current;
      list.forEach((city, index) => {
        const lat = city.lat * RAD;
        const lng = city.lng * RAD + l0;
        const cosLat = Math.cos(lat);
        const depth = sinP0 * Math.sin(lat) + cosP0 * cosLat * Math.cos(lng);
        if (depth <= 0) return;
        const x = c + r * cosLat * Math.sin(lng);
        const y = c - r * (cosP0 * Math.sin(lat) - sinP0 * cosLat * Math.cos(lng));
        ctx.fillStyle = "#F97316";
        ctx.beginPath();
        ctx.arc(x, y, index === active ? 4 : 3, 0, Math.PI * 2);
        ctx.fill();
        if (index === active) {
          ctx.strokeStyle = "rgb(249 115 22 / 0.6)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 9, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  // The animation loop: only while playing.
  useEffect(() => {
    if (!playing || reduced) return;
    const frameMs = isLowEnd() ? 1000 / 30 : 0;
    let raf = 0;
    let last = performance.now();
    let drawn = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(now - last, 64) / 1000;
      last = now;
      const v = view.current;
      if (!v.dragging) {
        const left = v.target - v.lambda;
        v.phi += (v.phiTarget - v.phi) * Math.min(1, dt * 3);
        if (Math.abs(left) > 0.2) v.lambda += left * Math.min(1, dt * 3.5);
        else {
          v.lambda += DRIFT * dt * 0.15;
          v.target = v.lambda;
        }
      }
      if (now - drawn >= frameMs) {
        drawn = now;
        draw.current();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, reduced]);

  function pick(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const box = canvas.getBoundingClientRect();
    const size = box.width;
    const r = size / 2 - 2;
    const c = size / 2;
    const { lambda, phi } = view.current;
    const l0 = lambda * RAD;
    const p0 = phi * RAD;
    let best = -1;
    let bestDistance = 16;
    props.current.cities.forEach((city, index) => {
      const lat = city.lat * RAD;
      const lng = city.lng * RAD + l0;
      const cosLat = Math.cos(lat);
      if (Math.sin(p0) * Math.sin(lat) + Math.cos(p0) * cosLat * Math.cos(lng) <= 0) return;
      const x = c + r * cosLat * Math.sin(lng);
      const y = c - r * (Math.cos(p0) * Math.sin(lat) - Math.sin(p0) * cosLat * Math.cos(lng));
      const distance = Math.hypot(clientX - box.left - x, clientY - box.top - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });
    if (best >= 0) props.current.onPick(best);
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ touchAction: "pan-y" }}
      onPointerDown={(event) => {
        const v = view.current;
        v.dragging = true;
        v.moved = 0;
        v.lastX = v.startX = event.clientX;
        v.lastY = v.startY = event.clientY;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const v = view.current;
        if (!v.dragging) return;
        v.lambda += (event.clientX - v.lastX) * 0.45;
        v.phi = Math.max(-60, Math.min(60, v.phi - (event.clientY - v.lastY) * 0.3));
        v.target = v.lambda;
        v.phiTarget = v.phi;
        v.lastX = event.clientX;
        v.lastY = event.clientY;
        v.moved = Math.max(v.moved, Math.hypot(event.clientX - v.startX, event.clientY - v.startY));
        if (reduced || !playing) draw.current();
      }}
      onPointerUp={(event) => {
        const v = view.current;
        v.dragging = false;
        if (v.moved < CLICK_SLOP) pick(event.clientX, event.clientY);
      }}
      onPointerCancel={() => {
        view.current.dragging = false;
      }}
    />
  );
}
