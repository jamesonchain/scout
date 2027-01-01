"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import {
  leavesPage,
  poppedTo,
  readReturnSnapshot,
  shouldRestore,
  writeReturnSnapshot,
  type ReturnSnapshot,
} from "@/lib/navigation/return-position";

/** Lists that have shown since this page loaded (see shouldRestore). */
const shownSinceLoad = new Set<string>();

/** Whether the browser loaded this page by going back or forward. */
function loadedByHistory(): boolean {
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return entry?.type === "back_forward";
}

/** How long the item the user came back from stays highlighted. */
export const RETURN_HIGHLIGHT_MS = 2_400;

type Options<Extra> = {
  /** One name per list: "leads", "searches", "pipeline". */
  list: string;
  /** State the list keeps outside the URL (folded sections), saved with the position. */
  extra?: () => Extra;
  /** Puts that state back. Runs before the scroll, so the rows are where they were. */
  restoreExtra?: (extra: Extra) => void;
  /** False while the rows are still loading; the position waits for them. */
  ready?: boolean;
};

const visible = (element: Element) => element.getClientRects().length > 0;

function innerScrollers(): Record<string, [number, number]> {
  const scrollers: Record<string, [number, number]> = {};
  for (const element of document.querySelectorAll<HTMLElement>("[data-return-scroll]")) {
    if (!visible(element)) continue;
    scrollers[element.dataset.returnScroll!] = [element.scrollLeft, element.scrollTop];
  }
  return scrollers;
}

/** The visible element for an item: the table row on a desktop, the card on a phone. */
function itemElement(id: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-return-id="${CSS.escape(id)}"]`);
  return [...all].find(visible) ?? null;
}

/**
 * Brings a list back to where the user left it when they come back with
 * Back (the Back to link, the browser or phone back button, or a swipe):
 * the same scroll, inner scrollers and folded sections, with the item they
 * opened briefly highlighted and focused. Opening the list fresh starts at
 * the top, as Next.js does for any new visit.
 *
 * The position is saved when an in-app link takes the user off the page,
 * and when the page is hidden some other way (a shortcut, router.push).
 * It's restored before the browser paints, after the rows have rendered,
 * so nothing jumps.
 */
export function useReturnPosition<Extra = unknown>({ list, extra, restoreExtra, ready = true }: Options<Extra>) {
  const { bfcacheId } = useRouter();
  const latest = useRef({ y: 0, itemId: null as string | null });
  const savedByLink = useRef(0);
  const extraRef = useRef(extra);
  const restoreExtraRef = useRef(restoreExtra);
  useEffect(() => {
    extraRef.current = extra;
    restoreExtraRef.current = restoreExtra;
  });
  const pending = useRef<{ snapshot: ReturnSnapshot; waitOneCommit: boolean } | null>(null);
  const highlight = useRef<{ item: HTMLElement; timer: number } | null>(null);
  useEffect(
    () => () => {
      if (!highlight.current) return;
      window.clearTimeout(highlight.current.timer);
      highlight.current.item.removeAttribute("data-returned");
      highlight.current = null;
    },
    [],
  );

  // Saving: on a link out of the page, and when the page is hidden or unmounted.
  useLayoutEffect(() => {
    const here = () => ({ path: window.location.pathname, search: window.location.search, visit: bfcacheId });
    const snapshot = (itemId: string | null): ReturnSnapshot => ({
      ...here(),
      y: latest.current.y,
      scrollers: innerScrollers(),
      itemId,
      extra: extraRef.current?.() ?? null,
      at: Date.now(),
    });
    latest.current.y = window.scrollY;

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        latest.current.y = window.scrollY;
      });
    };
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (!leavesPage(anchor, event, { origin: window.location.origin, path: window.location.pathname })) return;
      const itemId = anchor.closest<HTMLElement>("[data-return-id]")?.dataset.returnId ?? null;
      latest.current = { y: window.scrollY, itemId };
      savedByLink.current = Date.now();
      writeReturnSnapshot(list, snapshot(itemId));
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    // Capture, so it runs before Next.js handles the click and the page changes.
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, true);
      if (frame) window.cancelAnimationFrame(frame);
      // Left some other way (a keyboard shortcut, a toast's button): save where the list was.
      if (Date.now() - savedByLink.current > 2_000) writeReturnSnapshot(list, snapshot(null));
    };
  }, [list, bfcacheId]);

  // Restoring, step one: decide, and put back the state the rows depend on.
  useLayoutEffect(() => {
    const saved = readReturnSnapshot(list);
    const here = { path: window.location.pathname, search: window.location.search, visit: bfcacheId };
    const now = Date.now();
    const came = {
      firstSinceLoad: !shownSinceLoad.has(list),
      popped: poppedTo(`${here.path}${here.search}`, now),
      loadedByHistory: loadedByHistory(),
    };
    shownSinceLoad.add(list);
    if (!shouldRestore(saved, here, now, came)) return;
    // Both are kept: Next.js sometimes shows the list, then finishes the Back with a full page load, and the
    // fresh page needs them too. Leaving the list again writes a new position anyway.
    // Folded sections re-render first; the scroll waits for that commit, which also lands before paint.
    const rerenders = saved.extra !== null && Boolean(restoreExtraRef.current);
    pending.current = { snapshot: saved, waitOneCommit: rerenders };
    if (rerenders) restoreExtraRef.current?.(saved.extra as Extra);
  }, [list, bfcacheId]);

  // Step two, after every commit until it has run: once the rows are there, scroll, then point out the item.
  useLayoutEffect(() => {
    const waiting = pending.current;
    if (!waiting || !ready) return;
    if (waiting.waitOneCommit) {
      waiting.waitOneCommit = false;
      return;
    }
    pending.current = null;
    const saved = waiting.snapshot;
    for (const element of document.querySelectorAll<HTMLElement>("[data-return-scroll]")) {
      const position = saved.scrollers[element.dataset.returnScroll!];
      if (position) element.scrollTo({ left: position[0], top: position[1], behavior: "instant" });
    }
    window.scrollTo({ top: saved.y, behavior: "instant" });
    latest.current = { y: window.scrollY, itemId: saved.itemId };

    const item = saved.itemId ? itemElement(saved.itemId) : null;
    if (!item) return;
    const box = item.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) item.scrollIntoView({ block: "center", behavior: "instant" });
    item.setAttribute("data-returned", "");
    // Keyboard users carry on from the same item.
    const target =
      item.querySelector<HTMLElement>("[data-return-focus]") ?? item.querySelector<HTMLElement>("a[href]") ?? item.querySelector<HTMLElement>("button");
    target?.focus({ preventScroll: true });
    if (highlight.current) window.clearTimeout(highlight.current.timer);
    const timer = window.setTimeout(() => {
      item.removeAttribute("data-returned");
      highlight.current = null;
    }, RETURN_HIGHLIGHT_MS);
    highlight.current = { item, timer };
  });
}
