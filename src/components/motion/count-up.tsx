"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { tweenValue } from "@/lib/count-up";
import { formatMoney, formatNumber } from "@/lib/format";

const DURATION_MS = 400;

/**
 * A number that counts up from 0 when it first appears, and rolls to its
 * new value when it changes, within 400ms. With reduced motion it shows the
 * value at once. One text node, so the value reads the same to tests and
 * assistive tech once it settles.
 */
export function CountUp({
  value,
  format = "number",
  currency,
  className,
}: {
  value: number;
  /** "money" takes integer cents. */
  format?: "number" | "money";
  currency?: string;
  className?: string;
}) {
  const [shown, setShown] = useState<number | null>(null);
  const last = useRef(0);
  const text = (n: number) => (format === "money" ? formatMoney(n, currency) : formatNumber(n));

  // A layout effect, so the first frame after a client navigation already shows the start value.
  useLayoutEffect(() => {
    const from = last.current;
    last.current = value;
    if (from === value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(null);
      return;
    }
    const step = format === "money" && value % 100 === 0 ? 100 : 1;
    let frame = 0;
    let start: number | null = null;
    setShown(from);
    const tick = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      if (elapsed >= DURATION_MS) return setShown(null);
      setShown(tweenValue(from, value, elapsed, DURATION_MS, step));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      // Interrupted (a newer value, or React running effects twice in development): start over from here.
      last.current = from;
    };
  }, [value, format]);

  return (
    <span className={className}>{text(shown ?? value)}</span>
  );
}
