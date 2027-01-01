"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const COLORS = ["bg-orange-500", "bg-blue-500", "bg-emerald-500", "bg-violet-500", "bg-rose-500", "bg-cyan-600"];

function colorFor(name: string) {
  return COLORS[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLORS.length]!;
}

export function BusinessAvatar({ name, domain }: { name: string; domain: string | null }) {
  const [failed, setFailed] = useState(false);
  const favicon = domain ? `https://icons.duckduckgo.com/ip3/${domain}.ico` : null;
  return (
    <span className={cn("flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white", colorFor(name))} aria-hidden="true">
      {favicon && !failed ? (
        // Favicon providers are intentionally not routed through Next's image optimizer.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={favicon} alt="" className="size-full object-cover" onError={() => setFailed(true)} />
      ) : name.trim().slice(0, 1).toUpperCase()}
    </span>
  );
}
