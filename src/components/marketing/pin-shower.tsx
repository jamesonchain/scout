"use client";

import { useEffect, useState } from "react";

const WORD = "scout";
const PIN_COUNT = 36;
const SHOWER_MS = 3600;

type Pin = { id: number; left: number; delay: number; duration: number; size: number; spin: number; hue: string };

const HUES = ["var(--brand)", "#fbbf24", "var(--brand)", "#ef4444"];

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.getAttribute("role") === "combobox";
}

function makePins(): Pin[] {
  return Array.from({ length: PIN_COUNT }, (_, id) => ({
    id,
    left: Math.random() * 100,
    delay: Math.random() * 900,
    duration: 1600 + Math.random() * 1200,
    size: 18 + Math.random() * 18,
    spin: (Math.random() - 0.5) * 120,
    hue: HUES[id % HUES.length]!,
  }));
}

/**
 * A hidden treat on the public site: type "scout" anywhere (outside a form
 * field) and a shower of map pins falls across the page. Transform and
 * opacity only, nothing to click, gone in under four seconds, and never
 * for reduced motion.
 */
export function PinShower() {
  const [pins, setPins] = useState<Pin[] | null>(null);

  useEffect(() => {
    let typed = "";
    let timer = 0;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      if (event.key.length !== 1) return;
      typed = (typed + event.key.toLowerCase()).slice(-WORD.length);
      if (typed !== WORD) return;
      typed = "";
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setPins(makePins());
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setPins(null), SHOWER_MS + 900);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, []);

  if (!pins) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true" data-testid="pin-shower">
      {pins.map((pin) => (
        <svg
          key={pin.id}
          viewBox="0 0 24 32"
          className="pin-drop absolute top-0"
          style={
            {
              left: `${pin.left}%`,
              width: pin.size,
              animationDelay: `${pin.delay}ms`,
              animationDuration: `${pin.duration}ms`,
              "--spin": `${pin.spin}deg`,
            } as React.CSSProperties
          }
        >
          <path d="M12 31S1 18.5 1 11a11 11 0 0 1 22 0c0 7.5-11 20-11 20Z" style={{ fill: pin.hue }} />
          <circle cx="12" cy="11" r="4" fill="white" />
        </svg>
      ))}
    </div>
  );
}
