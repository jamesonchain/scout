"use client";

import { useEffect, useRef } from "react";

/**
 * Posts to `url` once, when the page is first visible to a person. Pages
 * opened in background tabs by link scanners or middle clicks count only
 * once they are shown.
 */
export function ViewBeacon({ url }: { url: string }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    const send = () => {
      if (sent.current || document.visibilityState !== "visible") return;
      sent.current = true;
      void fetch(url, { method: "POST", keepalive: true }).catch(() => undefined);
    };
    send();
    document.addEventListener("visibilitychange", send);
    return () => document.removeEventListener("visibilitychange", send);
  }, [url]);

  return null;
}
