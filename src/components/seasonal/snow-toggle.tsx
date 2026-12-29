"use client";

import { Snowflake } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { SEASON_KEYS } from "@/lib/season";
import { cn } from "@/lib/utils";
import { SNOW_EVENT } from "./snowfall";

const subscribe = (onChange: () => void) => {
  window.addEventListener(SNOW_EVENT, onChange);
  return () => window.removeEventListener(SNOW_EVENT, onChange);
};
/** Snow is on unless the visitor turned it off; the page script copies that to <html>. */
const snowOn = () => document.documentElement.dataset.snow !== "off";

/**
 * A small snowflake in the header, in season only, that turns the snow on
 * or off and remembers the choice on this device.
 */
/** Whether snow is on on this device, and a switch for it. Shared by the header button and the phone account menu. */
export function useSnowSetting(): [on: boolean, toggle: () => void] {
  const on = useSyncExternalStore(subscribe, snowOn, () => true);
  const toggle = () => {
    const next = !on;
    const html = document.documentElement;
    if (next) delete html.dataset.snow;
    else html.dataset.snow = "off";
    try {
      if (next) localStorage.removeItem(SEASON_KEYS.snow);
      else localStorage.setItem(SEASON_KEYS.snow, "off");
    } catch {
      // Private mode: the choice lasts for this page.
    }
    window.dispatchEvent(new Event(SNOW_EVENT));
  };
  return [on, toggle];
}

export function SnowToggle({ className }: { className?: string }) {
  const [on, toggle] = useSnowSetting();

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Falling snow"
      aria-pressed={on}
      title={on ? "Turn the snow off" : "Turn the snow on"}
      onClick={toggle}
      className={cn("season-only", className)}
    >
      <Snowflake className={cn("transition-opacity", on ? "text-sky-600 dark:text-sky-300" : "opacity-50")} aria-hidden="true" />
    </Button>
  );
}
