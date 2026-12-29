"use client";

import { useEffect, useRef } from "react";
import { seasonOnPage } from "@/lib/season";

const COLORS = ["#F97316", "#FB923C", "#FDBA74", "#FAFAFA", "#A1A1AA"];
/** In the Christmas season: Scout orange with Christmas red, pine green, gold and snow. */
const CHRISTMAS_COLORS = ["#F97316", "#DC2626", "#15803D", "#FACC15", "#FAFAFA"];
const PIECES = 48;

/**
 * A short burst of confetti from the top of the screen, once, for a
 * purchase. Animates only transform and opacity with the Web Animations
 * API, never blocks clicks, and draws nothing when reduced motion is on.
 * In the Christmas season it is a gentler burst in Christmas colors.
 * `origin` starts it from a point on screen instead, such as a card just
 * moved to Won, with fewer pieces when `small`.
 */
export function ConfettiBurst({ origin, small = false }: { origin?: { x: number; y: number }; small?: boolean } = {}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = root.current;
    if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const festive = seasonOnPage();
    const colors = festive ? CHRISTMAS_COLORS : COLORS;
    const pieces = Math.round((festive ? 36 : PIECES) * (small ? 0.5 : 1));
    const start = origin ? `left:${origin.x}px;top:${origin.y}px;` : "left:50%;top:18%;";
    const reach = small ? 0.5 : 1;
    const animations: Animation[] = [];
    for (let i = 0; i < pieces; i++) {
      const piece = document.createElement("span");
      const size = 6 + Math.random() * 6;
      piece.style.cssText = `position:absolute;${start}width:${size}px;height:${size * 0.45}px;border-radius:1px;background:${colors[i % colors.length]};opacity:0;will-change:transform,opacity;`;
      host.appendChild(piece);
      const angle = (Math.random() - 0.5) * Math.PI * 0.9;
      const distance = (180 + Math.random() * 260) * reach;
      const x = Math.sin(angle) * distance;
      const rise = -(120 + Math.random() * 160) * reach;
      const fall = (260 + Math.random() * 320) * reach;
      const spin = (Math.random() - 0.5) * 900;
      animations.push(
        piece.animate(
          [
            { transform: "translate(-50%, 0) rotate(0deg)", opacity: 1 },
            { transform: `translate(calc(-50% + ${x * 0.7}px), ${rise}px) rotate(${spin * 0.4}deg)`, opacity: 1, offset: 0.35 },
            { transform: `translate(calc(-50% + ${x}px), ${fall}px) rotate(${spin}deg)`, opacity: 0 },
          ],
          { duration: 1600 + Math.random() * 900, delay: Math.random() * 120, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "forwards" },
        ),
      );
    }
    return () => {
      animations.forEach((a) => a.cancel());
      host.replaceChildren();
    };
    // Each burst plays once, from where it was asked for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={root} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" />;
}
