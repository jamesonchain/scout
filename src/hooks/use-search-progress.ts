"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { type SearchSnapshot, isTerminal } from "@/lib/search-progress";

/**
 * Live progress for a search. Follows the server sent event stream until the
 * search finishes, then refreshes the page so the results render on the
 * server. EventSource reconnects on its own if the stream drops. `onDone`
 * runs once, just before that refresh.
 */
export function useSearchProgress(
  searchId: string,
  initial: SearchSnapshot,
  onDone?: (snapshot: SearchSnapshot) => void,
): SearchSnapshot {
  const router = useRouter();
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  const [snapshot, setSnapshot] = useState(initial);
  const done = isTerminal(initial.status);

  useEffect(() => {
    if (done) return;
    const source = new EventSource(`/api/searches/${searchId}/events`);

    source.addEventListener("progress", (event) => {
      const next = JSON.parse((event as MessageEvent<string>).data) as SearchSnapshot;
      setSnapshot(next);
      if (isTerminal(next.status)) {
        source.close();
        doneRef.current?.(next);
        router.refresh();
      }
    });

    return () => source.close();
  }, [searchId, done, router]);

  // While still queued, re-render the page now and then: the server runs the
  // search itself if the job runner has not picked it up (see rescueQueuedSearch).
  const queued = snapshot.status === "queued";
  useEffect(() => {
    if (!queued) return;
    const timer = setInterval(() => router.refresh(), 15_000);
    return () => clearInterval(timer);
  }, [queued, router]);

  return snapshot;
}
