"use client";

import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { parseHex, readableTextOn } from "@/lib/color";
import { cn } from "@/lib/utils";

type Props = {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  /** Width over height of both images. */
  aspectRatio?: number;
  accent?: string;
  className?: string;
};

const clamp = (value: number) => Math.min(100, Math.max(0, value));

/**
 * Compares the current site with the redesign. Drag the handle, click
 * anywhere, or focus the handle and use the arrow keys (Shift for bigger
 * steps, Home and End for the edges).
 */
export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeLabel = "Today",
  afterLabel = "Redesign",
  aspectRatio = 1440 / 900,
  accent = "#18181b",
  className,
}: Props) {
  const [position, setPosition] = useState(50);
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const moveTo = useCallback((clientX: number) => {
    const box = frame.current?.getBoundingClientRect();
    if (!box || box.width === 0) return;
    setPosition(clamp(((clientX - box.left) / box.width) * 100));
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    moveTo(event.clientX);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) moveTo(event.clientX);
  };
  const onPointerUp = () => {
    dragging.current = false;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2;
    const next: Record<string, number> = {
      ArrowLeft: position - step,
      ArrowDown: position - step,
      ArrowRight: position + step,
      ArrowUp: position + step,
      Home: 0,
      End: 100,
    };
    if (event.key in next) {
      event.preventDefault();
      setPosition(clamp(next[event.key]));
    }
  };

  return (
    <div
      ref={frame}
      className={cn(
        "relative w-full touch-none select-none overflow-hidden rounded-[10px] border bg-muted",
        className,
      )}
      style={{ aspectRatio }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- stored files, already sized */}
      <img src={afterSrc} alt={`${afterLabel}: the proposed new homepage`} className="absolute inset-0 size-full object-cover object-top" draggable={false} />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- stored files, already sized */}
        <img src={beforeSrc} alt={`${beforeLabel}: the current homepage`} className="absolute inset-0 size-full object-cover object-top" draggable={false} />
      </div>

      <span className="pointer-events-none absolute top-3 left-3 rounded-md bg-zinc-950/75 px-2 py-1 text-xs font-medium text-white">
        {beforeLabel}
      </span>
      <span
        className="pointer-events-none absolute top-3 right-3 rounded-md px-2 py-1 text-xs font-medium"
        style={{ backgroundColor: accent, color: readableTextOn(parseHex(accent) ?? { r: 24, g: 24, b: 27 }) }}
      >
        {afterLabel}
      </span>

      <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.12)]" style={{ left: `${position}%` }} />
      <div
        role="slider"
        tabIndex={0}
        aria-label="Compare the current site with the redesign"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        aria-valuetext={`${Math.round(position)}% current site`}
        onKeyDown={onKeyDown}
        className="absolute top-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-black/10 bg-white text-zinc-700 shadow-md outline-none focus-visible:ring-4 focus-visible:ring-black/20"
        style={{ left: `${position}%` }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="m9 7-5 5 5 5M15 7l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
