"use client";

import { useEffect, useState } from "react";
import { activeSectionId } from "@/lib/scroll";

/** How far down the viewport, below the header, a section must reach to count as current. */
const PROBE_RATIO = 0.3;

/**
 * The id of the section currently being read, out of `ids`, or null when the
 * reader is between them. Measured once per frame while scrolling.
 */
export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(" ");

  useEffect(() => {
    const sectionIds = key ? key.split(" ") : [];
    if (sectionIds.length === 0) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const header = document.querySelector<HTMLElement>("[data-site-header]")?.offsetHeight ?? 0;
      const probe = header + (window.innerHeight - header) * PROBE_RATIO;
      const boxes = sectionIds.flatMap((id) => {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        return rect ? [{ id, top: rect.top, bottom: rect.bottom }] : [];
      });
      setActive(activeSectionId(boxes, probe));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [key]);

  return key ? active : null;
}
