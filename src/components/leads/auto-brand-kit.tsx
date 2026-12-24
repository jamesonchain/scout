"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { loadBrandKitAction } from "@/app/(app)/leads/brand-actions";

/**
 * Looks up a lead's brand kit when its page opens without a recent one,
 * then refreshes the page so the kit, any contacts it added and the report
 * (made after it, in the business's colors) show. Runs in the browser so a
 * prefetch never pays for a lookup.
 */
export function AutoBrandKit({ leadId }: { leadId: string }) {
  const router = useRouter();
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void loadBrandKitAction(leadId).then((result) => {
      if (result.ok && result.changed) router.refresh();
    });
  }, [leadId, router]);
  return null;
}
