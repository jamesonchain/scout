"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { scanLeadsAction } from "@/app/(app)/leads/actions";
import { UpgradeSheet } from "@/components/billing/upgrade-sheet";

/**
 * Starts a lead's first scan when its page is opened. Runs in the browser
 * so prefetching the page never spends a credit.
 */
export function AutoScan({ leadId }: { leadId: string }) {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<{ message: string; noCredits: boolean } | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    scanLeadsAction([leadId]).then((result) => {
      if (result.ok) router.refresh();
      else setError({ message: result.error ?? "Could not start the scan.", noCredits: result.code === "no_credits" });
    });
  }, [leadId, router]);

  return error ? (
    <p role="alert" className="text-sm text-destructive">
      {error.message}{" "}
      {error.noCredits ? <UpgradeSheet open onOpenChange={(open) => { if (!open) setError(null); }} /> : null}
    </p>
  ) : null;
}
