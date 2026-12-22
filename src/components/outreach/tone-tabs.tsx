"use client";

import { useRef } from "react";
import { OUTREACH_TONES, type OutreachTone } from "@/config/outreach";
import { cn } from "@/lib/utils";

type Props = {
  value: OutreachTone;
  onChange: (tone: OutreachTone) => void;
  /** id prefix shared with the tab panel, for aria-controls. */
  idPrefix: string;
};

/** Switches between the three first email tones. Arrow keys move between tabs. */
export function ToneTabs({ value, onChange, idPrefix }: Props) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (from: number, delta: number) => {
    const next = (from + delta + OUTREACH_TONES.length) % OUTREACH_TONES.length;
    onChange(OUTREACH_TONES[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label="Tone" className="inline-flex rounded-md border bg-muted/50 p-0.5">
      {OUTREACH_TONES.map((tone, i) => {
        const selected = tone.id === value;
        return (
          <button
            key={tone.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${tone.id}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel`}
            tabIndex={selected ? 0 : -1}
            title={tone.description}
            onClick={() => onChange(tone.id)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") move(i, 1);
              else if (e.key === "ArrowLeft") move(i, -1);
              else if (e.key === "Home") move(0, 0);
              else if (e.key === "End") move(OUTREACH_TONES.length - 1, 0);
              else return;
              e.preventDefault();
            }}
            className={cn(
              "rounded-[5px] px-3 py-1 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              selected && "bg-background text-foreground shadow-xs",
            )}
          >
            {tone.label}
          </button>
        );
      })}
    </div>
  );
}
