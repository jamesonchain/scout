"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { checkLeadContactsAction } from "@/app/(app)/leads/contact-actions";
import { Spinner } from "@/components/ui/spinner";

/**
 * Looks for a way to reach a business when its lead opens and no one has
 * looked yet, then refreshes the page to show what was found. Runs in the
 * browser so a prefetch never pays for a lookup.
 */
export function AutoContactCheck({ leadId }: { leadId: string }) {
  const router = useRouter();
  const started = useRef(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const result = await checkLeadContactsAction(leadId);
      if (result.ok && result.changed) router.refresh();
      else setDone(true);
    })();
  }, [leadId, router]);
  if (done) return null;
  return (
    <p role="status" className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <Spinner className="size-3.5" />
      Looking for a way to reach them, at no cost to you
    </p>
  );
}
