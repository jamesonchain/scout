"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { type NavKind, recordNavigation, samePath } from "@/lib/navigation/history-stack";
import { readNavStack, rememberUrl, writeNavStack } from "@/lib/navigation/storage";

/**
 * Records every page this tab visits inside Scout, so back controls can
 * return to the previous page (with its scroll and filters) when there was
 * one. Renders nothing.
 */
export function NavigationTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const first = useRef(true);
  const popped = useRef(false);

  useEffect(() => {
    const onPop = () => {
      popped.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const query = searchParams.toString();
    const url = query ? `${pathname}?${query}` : pathname;
    const stack = readNavStack();
    let kind: NavKind = "push";
    if (first.current) kind = "load";
    else if (popped.current) kind = "pop";
    else if (stack && samePath(stack.entries[stack.index] ?? "", url)) kind = "replace";
    first.current = false;
    popped.current = false;
    writeNavStack(recordNavigation(stack, url, kind));
    rememberUrl(pathname, url);
  }, [pathname, searchParams]);

  return null;
}
