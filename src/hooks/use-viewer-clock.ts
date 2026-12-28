"use client";

import { useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const serverTimeZone = () => "UTC";

/**
 * The visitor's time zone and the time the page opened, for labels such as
 * "Today" and "14:05". The server and the first render in the browser both
 * use UTC so hydration matches; the browser then switches to its own zone.
 */
export function useViewerClock(): { timeZone: string; now: Date } {
  const timeZone = useSyncExternalStore(subscribe, browserTimeZone, serverTimeZone);
  const [now] = useState(() => new Date());
  return { timeZone, now };
}
