"use client";

import { useEffect, useRef } from "react";

/** Tells Scout a person opened the report. Runs once, after the page is visible. */
export function ReportViewBeacon({ slug }: { slug: string }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    const send = () => {
      if (sent.current || document.visibilityState !== "visible") return;
      sent.current = true;
      void fetch(`/api/r/${encodeURIComponent(slug)}/view`, { method: "POST", keepalive: true }).catch(() => undefined);
    };
    // Background tabs (opened by link scanners or middle clicks) count only once shown.
    send();
    document.addEventListener("visibilitychange", send);
    return () => document.removeEventListener("visibilitychange", send);
  }, [slug]);

  return null;
}
