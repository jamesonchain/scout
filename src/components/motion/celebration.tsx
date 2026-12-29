"use client";

import { PartyPopper, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ConfettiBurst } from "@/components/billing/confetti-burst";
import { CELEBRATIONS, type CelebrationKind, claimCelebration } from "@/lib/celebrations";

type Active = { id: number; kind: CelebrationKind; count: number };

let active: Active | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

const storage = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

/**
 * Celebrates a first (first search, first report out, first deal won) once
 * per workspace in this browser. Safe to call every time the moment
 * happens: only the first call shows anything.
 */
export function celebrate(kind: CelebrationKind, workspaceId: string, count = 0) {
  if (!claimCelebration(storage(), kind, workspaceId)) return;
  active = { id: nextId++, kind, count };
  emit();
}

const dismiss = () => {
  active = null;
  emit();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const SHOW_MS = 6000;

/**
 * Where celebrations appear: a card at the bottom of the screen with a
 * burst of confetti (none with reduced motion). It never blocks the page,
 * screen readers hear it once, and it goes away by itself or with Escape.
 */
export function CelebrationHost() {
  const current = useSyncExternalStore(subscribe, () => active, () => null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!current || paused) return;
    const timer = window.setTimeout(dismiss, SHOW_MS);
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && dismiss();
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [current, paused]);

  if (!current) return null;
  const copy = CELEBRATIONS[current.kind];
  return (
    <>
      <ConfettiBurst key={current.id} />
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[61] flex justify-center px-4">
        <div
          role="status"
          className="pop-in pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand-text dark:bg-brand/15 dark:text-brand">
            <PartyPopper className="size-4.5" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-sm font-semibold">{copy.title}</p>
            <p className="text-sm text-muted-foreground">{copy.body(current.count)}</p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="-m-1 rounded-md p-1 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <X className="size-4" aria-hidden="true" />
            <span className="sr-only">Dismiss</span>
          </button>
        </div>
      </div>
    </>
  );
}
