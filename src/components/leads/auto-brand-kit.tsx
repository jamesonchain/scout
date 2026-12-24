"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { loadBrandKitAction } from "@/app/(app)/leads/brand-actions";
import { createReportAction } from "@/app/(app)/leads/report-actions";

/**
 * Looks up a lead's brand kit when its page opens without a recent one,
 * then refreshes the page so the kit and any contacts it added show. Runs
 * in the browser so a prefetch never pays for a lookup. With
 * `createReport`, it then makes the lead's report, so the report uses the
 * business's colors; a failed lookup still makes it, without them.
 */
export function AutoBrandKit({ leadId, createReport }: { leadId: string; createReport: boolean }) {
  const router = useRouter();
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const brand = await loadBrandKitAction(leadId);
      let refresh = brand.ok && brand.changed;
      if (createReport) refresh = (await createReportAction(leadId)).ok || refresh;
      if (refresh) router.refresh();
    })();
  }, [leadId, createReport, router]);
  return null;
}
