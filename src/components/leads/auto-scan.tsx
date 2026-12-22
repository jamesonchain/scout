"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { scanLeadsAction } from "@/app/(app)/leads/actions";
import { routes } from "@/config/routes";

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
      {error.noCredits ? (
        <Link href={routes.settingsBilling} className="font-medium underline underline-offset-4">
          Buy credits
        </Link>
      ) : null}
    </p>
  ) : null;
}
