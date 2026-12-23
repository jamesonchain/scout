"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { countUpValue } from "@/lib/count-up";

const DURATION_MS = 900;

/**
 * Counts from 0 up to `target` the first time the returned ref scrolls into
 * view. Returns undefined before and after counting (show the real value),
 * and never counts when reduced motion is requested.
 */
export function useCountUp<T extends Element>(target: number) {
  const ref = useRef<T>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const [value, setValue] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (!inView || reduce) return;
    let frame = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      if (elapsed >= DURATION_MS) {
        setValue(undefined);
        return;
      }
      setValue(countUpValue(target, elapsed, DURATION_MS));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduce, target]);

  return { ref, value };
}
