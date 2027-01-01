"use client";

import { X } from "lucide-react";
import { SEASON_KEYS, seasonId } from "@/lib/season";

/** Hides the Christmas bar for the rest of the season, on this device. */
export function DismissSeasonBanner() {
  const dismiss = () => {
    document.documentElement.dataset.seasonBanner = "dismissed";
    try {
      localStorage.setItem(SEASON_KEYS.banner, seasonId(new Date()));
    } catch {
      // Private mode: hidden for this page only.
    }
  };
  return (
    <button
      type="button"
      onClick={dismiss}
      aria-label="Dismiss the Christmas message"
      className="absolute top-1/2 right-1 inline-flex size-12 -translate-y-1/2 items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none md:size-9"
    >
      <X className="size-4" aria-hidden="true" />
    </button>
  );
}
