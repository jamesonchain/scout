"use client";

import { type ReactNode, useRef } from "react";
import { cn } from "@/lib/utils";

/** The furthest the content moves toward the pointer, in px. */
const PULL = 8;

/**
 * Pulls its content a few pixels toward a mouse pointer hovering over it,
 * and lets it spring back on leave. Transform only; touch screens and
 * reduced motion get no pull. The content keeps its own press state.
 */
export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  function move(event: React.PointerEvent<HTMLSpanElement>) {
    const element = ref.current;
    if (!element || event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = element.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width - 0.5) * 2;
    const y = ((event.clientY - box.top) / box.height - 0.5) * 2;
    element.style.transition = "transform 120ms ease-out";
    element.style.transform = `translate3d(${(x * PULL).toFixed(1)}px, ${(y * PULL * 0.6).toFixed(1)}px, 0)`;
  }

  function leave() {
    const element = ref.current;
    if (!element) return;
    element.style.transition = "transform 450ms cubic-bezier(0.2, 1.6, 0.4, 1)";
    element.style.transform = "";
  }

  return (
    <span ref={ref} onPointerMove={move} onPointerLeave={leave} className={cn("inline-flex will-change-transform", className)}>
      {children}
    </span>
  );
}
