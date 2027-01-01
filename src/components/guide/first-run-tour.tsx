"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { GuideVisual } from "@/components/guide/guide-visual";
import { completeFirstRunTourAction } from "@/app/(app)/overview/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { routes } from "@/config/routes";
import { guideSection, TOUR_SECTION_IDS } from "@/content/guide";
import { REPLAY_TOUR_EVENT, tourDoneCookie } from "@/lib/tour";
import { cn } from "@/lib/utils";

const STOPS = TOUR_SECTION_IDS.map((id) => guideSection(id));

/**
 * Five stops through Scout (Searches, Leads, Scan, Templates, Pipeline),
 * shown once on the dashboard after sign up. Skipping or finishing marks it
 * done in this browser (the layout reads the cookie, so it never flashes);
 * Help can replay it at any time.
 */
export function FirstRunTour({ done, hasSearches }: { done: boolean; hasSearches: boolean }) {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(done);
  const [replaying, setReplaying] = useState(false);
  const [step, setStep] = useState(0);
  const open = !hasSearches && (replaying || (!dismissed && pathname === routes.overview));

  useEffect(() => {
    const replay = () => {
      setStep(0);
      setReplaying(true);
    };
    window.addEventListener(REPLAY_TOUR_EVENT, replay);
    return () => window.removeEventListener(REPLAY_TOUR_EVENT, replay);
  }, []);

  function close() {
    document.cookie = tourDoneCookie();
    void completeFirstRunTourAction();
    setDismissed(true);
    setReplaying(false);
  }

  const stop = STOPS[step]!;
  const last = step === STOPS.length - 1;

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : close())}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-5 overflow-y-auto sm:max-w-2xl max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:left-0 max-md:w-full max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-t-2xl max-md:rounded-b-none max-md:p-5 max-md:pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <DialogHeader>
          <p className="text-xs font-medium text-muted-foreground tabular-nums">
            Tour · {step + 1} of {STOPS.length}
          </p>
          <DialogTitle>{stop.title}</DialogTitle>
          <DialogDescription>{stop.summary}</DialogDescription>
        </DialogHeader>
        <GuideVisual key={stop.id} visual={stop.visual} />
        <p className="text-sm text-pretty">{stop.when}</p>
        <div className="flex justify-center gap-1.5" aria-hidden="true">
          {STOPS.map((s, i) => (
            <span key={s.id} className={cn("h-1.5 rounded-full transition-all motion-reduce:transition-none", i === step ? "w-5 bg-brand" : "w-1.5 bg-muted-foreground/30")} />
          ))}
        </div>
        <DialogFooter className="flex-row items-center justify-between gap-2 sm:justify-between">
          <Button variant="ghost" onClick={close}>
            Skip tour
          </Button>
          <div className="flex gap-2">
            {step > 0 ? (
              <Button variant="outline" onClick={() => setStep(step - 1)}>
                <ArrowLeft aria-hidden="true" />
                Back
              </Button>
            ) : null}
            {last ? (
              <Button asChild variant="brand">
                <Link href={routes.newSearch} onClick={close}>
                  Start your first search
                </Link>
              </Button>
            ) : (
              <Button onClick={() => setStep(step + 1)}>
                Next
                <ArrowRight aria-hidden="true" />
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Starts the tour again from the beginning, wherever you are. */
export function ReplayTourButton() {
  return (
    <Button variant="outline" onClick={() => window.dispatchEvent(new Event(REPLAY_TOUR_EVENT))}>
      Replay tour
    </Button>
  );
}
