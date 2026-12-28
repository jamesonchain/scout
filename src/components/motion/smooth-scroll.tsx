"use client";

import type Lenis from "lenis";
import { useEffect } from "react";
import { samePageHash, scrollTargetTop } from "@/lib/scroll";

function headerHeight(): number {
  return document.querySelector<HTMLElement>("[data-site-header]")?.offsetHeight ?? 0;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function topOf(element: Element): number {
  return scrollTargetTop(element.getBoundingClientRect().top, window.scrollY, headerHeight());
}

/** The page's Lenis instance once it has loaded, so jumps glide with the same easing as the wheel. */
let lenis: Lenis | null = null;

function scrollToY(top: number) {
  if (lenis && !prefersReducedMotion()) {
    lenis.scrollTo(top, { duration: 1.1 });
    return;
  }
  window.scrollTo({ top, behavior: prefersReducedMotion() ? "instant" : "smooth" });
}

/**
 * Lenis smooths wheel and trackpad scrolling. It loads once the page is idle
 * so it never delays the first paint, and never for reduced motion or touch
 * screens (where native momentum is already right). It pauses whenever a
 * dialog or menu locks the page's scroll.
 */
function startLenis(): () => void {
  if (prefersReducedMotion() || window.matchMedia("(pointer: coarse)").matches) return () => {};
  let cancelled = false;
  let observer: MutationObserver | null = null;
  const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 1200));
  const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
  const handle = idle(() => {
    void import("lenis").then(({ default: LenisClass }) => {
      if (cancelled) return;
      lenis = new LenisClass({ autoRaf: true, lerp: 0.12, allowNestedScroll: true });
      const syncLock = () => (document.body.hasAttribute("data-scroll-locked") ? lenis?.stop() : lenis?.start());
      observer = new MutationObserver(syncLock);
      observer.observe(document.body, { attributes: true, attributeFilter: ["data-scroll-locked"] });
    });
  });
  return () => {
    cancelled = true;
    cancelIdle(handle);
    observer?.disconnect();
    lenis?.destroy();
    lenis = null;
  };
}

/** Moves focus to the section so keyboard and screen reader users land there too. */
function focusSection(element: HTMLElement) {
  if (!element.hasAttribute("tabindex")) element.setAttribute("tabindex", "-1");
  element.focus({ preventScroll: true });
}

/**
 * Smooth in-page jumps for the marketing site. A click on a link to a
 * section of the current page scrolls it just below the sticky header and
 * records the hash in the URL. Back and forward between those entries
 * scroll smoothly too. Reduced motion makes every jump instant. On desktop,
 * Lenis smooths the wheel too.
 */
export function SmoothScroll() {
  useEffect(() => {
    let lastY = window.scrollY;
    let lastPath = window.location.pathname;

    const onScroll = () => {
      lastY = window.scrollY;
    };

    // Capture phase: runs before Next.js Link, which skips clicks that are already handled.
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const id = samePageHash(anchor.getAttribute("href") ?? "", window.location.href);
      if (!id) return;
      const section = document.getElementById(id);
      if (!section) return;

      event.preventDefault();
      scrollToY(topOf(section));
      if (window.location.hash !== `#${encodeURIComponent(id)}`) {
        window.history.pushState(window.history.state, "", `#${encodeURIComponent(id)}`);
      }
      lastPath = window.location.pathname;
      focusSection(section);
    };

    const onPopState = () => {
      const samePage = window.location.pathname === lastPath;
      lastPath = window.location.pathname;
      if (!samePage || prefersReducedMotion()) return;
      const from = lastY;
      // The browser restores the entry's scroll position around this event;
      // read it on the next frame, then glide there from where we were.
      requestAnimationFrame(() => {
        const id = decodeURIComponent(window.location.hash.slice(1));
        const section = id ? document.getElementById(id) : null;
        const to = section ? topOf(section) : window.scrollY;
        if (Math.abs(to - from) < 2) return;
        if (lenis) {
          lenis.scrollTo(from, { immediate: true, force: true });
          lenis.scrollTo(to, { duration: 1.1, force: true });
          return;
        }
        window.scrollTo({ top: from, behavior: "instant" });
        window.scrollTo({ top: to, behavior: "smooth" });
      });
    };

    const stopLenis = startLenis();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick, { capture: true });
    window.addEventListener("popstate", onPopState);
    return () => {
      stopLenis();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, { capture: true });
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  return null;
}
