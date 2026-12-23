/** Space left between the sticky header and a section heading after an in-page jump. */
export const SCROLL_GAP = 16;

/**
 * The section id a link points to when it is a jump within the current page,
 * such as "#pricing" or "/#pricing" while on "/". Links to other pages, and
 * links without a fragment, return null so the browser or router handles them.
 */
export function samePageHash(href: string, current: string): string | null {
  let target: URL;
  let here: URL;
  try {
    here = new URL(current);
    target = new URL(href, here);
  } catch {
    return null;
  }
  if (target.origin !== here.origin || target.pathname !== here.pathname || target.search !== here.search) return null;
  const id = decodeURIComponent(target.hash.slice(1));
  return id || null;
}

/**
 * Where to scroll so an element sits just below the sticky header.
 * `elementTop` is the element's top relative to the viewport.
 */
export function scrollTargetTop(elementTop: number, scrollY: number, headerHeight: number, gap = SCROLL_GAP): number {
  return Math.max(0, Math.round(elementTop + scrollY - headerHeight - gap));
}

export type SectionBox = { id: string; top: number; bottom: number };

/**
 * The section that holds the probe line (a y position in the viewport), or
 * null between tracked sections. Boxes are in viewport coordinates.
 */
export function activeSectionId(sections: readonly SectionBox[], probe: number): string | null {
  for (const section of sections) {
    if (section.top <= probe && probe < section.bottom) return section.id;
  }
  return null;
}
