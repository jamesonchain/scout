"use client";

import { CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { celebrate } from "@/components/motion/celebration";
import { formatNumber } from "@/lib/format";
import { searchDoneKey } from "./search-progress";

/**
 * A short success line when a search finishes while you watch it: how many
 * leads it found. The workspace's first search also gets its one time
 * celebration. Shows nothing when you open a search that finished earlier.
 */
export function SearchDoneMoment({
  searchId,
  workspaceId,
  isFirst,
}: {
  searchId: string;
  workspaceId: string;
  isFirst: boolean;
}) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.sessionStorage.getItem(searchDoneKey(searchId));
      window.sessionStorage.removeItem(searchDoneKey(searchId));
    } catch {
      return;
    }
    if (stored === null) return;
    const found = Number(stored) || 0;
    // Reading session storage can only happen after mount; this runs once per finished search.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCount(found);
    if (isFirst) celebrate("first-search", workspaceId, found);
    const timer = window.setTimeout(() => setCount(null), 6000);
    return () => window.clearTimeout(timer);
  }, [searchId, workspaceId, isFirst]);

  if (count === null) return null;
  return (
    <p
      role="status"
      className="pop-in flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium"
    >
      <CircleCheck className="size-4 text-success" aria-hidden="true" />
      Search done: <span className="num">{formatNumber(count)}</span> {count === 1 ? "lead" : "leads"} found.
    </p>
  );
}
