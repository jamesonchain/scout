"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

/**
 * Turns on page transitions from the first move to another page in the app.
 * The first load paints at once, with no fade, so its largest text never
 * waits on JavaScript; every page after that fades in. The switch happens in
 * a layout effect, before the new page's first paint.
 */
export function AppReady() {
  const pathname = usePathname();
  const first = useRef(pathname);
  useLayoutEffect(() => {
    if (pathname !== first.current) document.documentElement.setAttribute("data-app-ready", "");
  }, [pathname]);
  useLayoutEffect(() => () => document.documentElement.removeAttribute("data-app-ready"), []);
  return null;
}
