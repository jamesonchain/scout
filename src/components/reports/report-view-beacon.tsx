"use client";

import { ViewBeacon } from "@/components/tracking/view-beacon";

/** Tells Scout a person opened the report. Runs once, after the page is visible. */
export function ReportViewBeacon({ slug }: { slug: string }) {
  return <ViewBeacon url={`/api/r/${encodeURIComponent(slug)}/view`} />;
}
