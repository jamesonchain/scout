"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { createReportAction } from "@/app/(app)/leads/report-actions";

/**
 * Creates a scanned lead's audit report when its page opens without one,
 * so every template can link to it. Free, and runs in the browser so a
 * prefetch never creates one. A failure is quiet: the templates simply
 * leave the link out, and the report card offers to try again.
 */
export function AutoReport({ leadId }: { leadId: string }) {
  const router = useRouter();
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void createReportAction(leadId).then((result) => {
      if (result.ok) router.refresh();
    });
  }, [leadId, router]);
  return null;
}
