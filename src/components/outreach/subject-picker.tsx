"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  options: string[];
  value: string;
  onChange: (subject: string) => void;
  disabled?: boolean;
};

/** Pick one of the written subject lines. A native radio group, so arrow keys work. */
export function SubjectPicker({ options, value, onChange, disabled }: Props) {
  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="mb-2 text-xs font-medium text-muted-foreground">Subject line</legend>
      <div className="flex flex-col gap-1">
        {options.map((option, i) => {
          const selected = option === value;
          return (
            <label
              key={option}
              className={cn(
                "group flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring",
                selected ? "border-primary/40 bg-primary/5" : "border-transparent hover:bg-muted/60",
              )}
            >
              <input
                type="radio"
                name="subject"
                value={option}
                checked={selected}
                onChange={() => onChange(option)}
                className="sr-only"
              />
              <span className="num w-4 text-xs text-muted-foreground" aria-hidden="true">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">{option}</span>
              <Check
                className={cn("size-4 shrink-0 text-primary", selected ? "opacity-100" : "opacity-0")}
                aria-hidden="true"
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
