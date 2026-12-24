"use client";

import { Search } from "lucide-react";
import { useDeferredValue, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import type { GuideSection } from "@/content/guide";
import { GuideSectionView } from "./guide-section";

/** Words to match: the title, summary, body and when to use it. */
const haystack = (section: GuideSection) =>
  [section.title, section.summary, section.when, ...section.body].join(" ").toLowerCase();

/** Every section whose text contains every word typed. */
export function matchSections(sections: readonly GuideSection[], query: string): GuideSection[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...sections];
  return sections.filter((section) => {
    const text = haystack(section);
    return words.every((word) => text.includes(word));
  });
}

/** The guide inside the app, with a search box that narrows it to the parts that mention what you typed. */
export function GuideBrowser({ sections }: { sections: readonly GuideSection[] }) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const shown = matchSections(sections, deferred);
  const id = useId();

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-search`} className="sr-only">
          Search the guide
        </label>
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id={`${id}-search`}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search the guide, like “credits” or “follow up”"
            className="pl-8"
            aria-describedby={`${id}-count`}
          />
        </div>
        <p id={`${id}-count`} role="status" className="text-xs text-muted-foreground">
          {deferred.trim()
            ? shown.length === 0
              ? "Nothing in the guide mentions that. Try another word, or email support below."
              : `${shown.length} ${shown.length === 1 ? "section mentions" : "sections mention"} “${deferred.trim()}”.`
            : `${sections.length} sections.`}
        </p>
      </div>
      <div className="flex flex-col gap-16">
        {shown.map((section) => (
          <GuideSectionView key={section.id} section={section} />
        ))}
      </div>
    </div>
  );
}
