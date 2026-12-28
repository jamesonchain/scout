"use client";

import { type ReactNode, useRef } from "react";
import { useSceneActive } from "@/hooks/use-scene-active";

/** The furthest a card leans toward the pointer, in degrees. */
const MAX_TILT = 6;

/**
 * Wraps the feature cards: a soft spotlight follows the mouse over a card,
 * the card leans toward it by up to 6 degrees, and the cards' looping demos
 * pause whenever the grid is off screen. Mouse only, and no lean with
 * reduced motion; keyboard and touch see the cards as they are.
 */
export function BentoGrid({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const active = useSceneActive(ref, "120px");

  function move(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const card = (event.target as Element).closest<HTMLElement>("[data-bento-card]");
    if (!card) return;
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    card.style.transform = `perspective(900px) rotateX(${((0.5 - y) * MAX_TILT * 2).toFixed(2)}deg) rotateY(${((x - 0.5) * MAX_TILT * 2).toFixed(2)}deg)`;
  }

  function leave(event: React.PointerEvent<HTMLDivElement>) {
    const card = (event.target as Element).closest<HTMLElement>("[data-bento-card]");
    if (card) card.style.transform = "";
  }

  return (
    <div
      ref={ref}
      data-paused={active ? undefined : ""}
      onPointerMove={move}
      onPointerOut={leave}
      className={className}
    >
      {children}
    </div>
  );
}
