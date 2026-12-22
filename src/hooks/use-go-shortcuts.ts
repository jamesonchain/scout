"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { MAIN_NAV, SECONDARY_NAV } from "@/config/navigation";
import { createSequenceMatcher, isTypingTarget } from "@/lib/keyboard";

/** Linear-style "go to" shortcuts: G then O for Overview, G then S for Searches. */
export function useGoShortcuts() {
  const router = useRouter();

  useEffect(() => {
    const match = createSequenceMatcher(
      [...MAIN_NAV, ...SECONDARY_NAV].map((item) => ({ keys: item.shortcut, value: item.href })),
    );
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return;
      const href = match(event.key, event.timeStamp);
      if (href) {
        event.preventDefault();
        router.push(href);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);
}
