"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * Holds the How it works story in place while the page scrolls past it, and
 * writes how far through it the reader is as `--p` (0 to 1) and the current
 * step as `data-step`. No React state changes while scrolling: CSS draws
 * every frame from those two values. Reduced motion skips all of it.
 */
export function HowItWorksScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let near = false;

    const update = () => {
      frame = 0;
      const box = element.getBoundingClientRect();
      const travel = box.height - window.innerHeight;
      const p = travel > 0 ? Math.min(1, Math.max(0, -box.top / travel)) : 1;
      element.style.setProperty("--p", p.toFixed(3));
      const step = p < 0.34 ? "0" : p < 0.66 ? "1" : "2";
      if (element.dataset.step !== step) element.dataset.step = step;
    };
    const schedule = () => {
      if (near && !frame) frame = requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(([entry]) => {
      near = Boolean(entry?.isIntersecting);
      schedule();
    });
    observer.observe(element);
    element.dataset.ready = "";
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div ref={ref} className="story" data-step="0">
      {children}
    </div>
  );
}
