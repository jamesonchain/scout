"use client";

import { ArrowRight, Radar } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Container } from "@/components/layout/container";
import { CityMap, LeadCard, Pins } from "@/components/marketing/hero/scene-parts";
import { EXAMPLE_SCANS, type ExampleScan } from "@/components/marketing/hero/example-scans";
import { SectionHeading } from "@/components/marketing/section-heading";
import { LocationCombobox } from "@/components/places/location-combobox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { matchNiche } from "@/config/niches";
import { SUGGESTED_NICHES } from "@/config/onboarding";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";
import type { Place } from "@/lib/places/rank";
import { cn } from "@/lib/utils";

/** Onboarding picks this up after sign up, so the first search is the one tried here. */
const ONBOARDING_DRAFT_KEY = "scout:onboarding-draft";

type Preview = { niche: string; place: string; placeId: number | null; example: ExampleScan; run: number };

/** The sample whose niche is closest to what was typed, for an honest "this is the kind of card you get". */
function exampleFor(niche: string): ExampleScan {
  const wanted = matchNiche(niche)?.id;
  return EXAMPLE_SCANS.find((scan) => matchNiche(scan.search.split(" in ")[0]!)?.id === wanted) ?? EXAMPLE_SCANS[0]!;
}

function saveOnboardingDraft(preview: Preview) {
  try {
    window.sessionStorage.setItem(
      ONBOARDING_DRAFT_KEY,
      JSON.stringify({ step: 0, answers: { niche: preview.niche, city: preview.place, placeId: preview.placeId } }),
    );
  } catch {
    // Storage blocked: sign up still works, the visitor types them again.
  }
}

/**
 * "Try it now" on the home page: type a niche and pick a city with the real
 * city suggestions, and see an animated preview of a search there, with a
 * card from a real sample report, labelled Example. Nothing is searched and
 * nothing is invented for the chosen city; the next step is signing up for
 * the free leads, with the niche and city carried into onboarding.
 */
export function TryItPlayground() {
  const trialLeads = getPlan("trial").credits;
  const [niche, setNiche] = useState("");
  const [place, setPlace] = useState<{ text: string; picked: Place | null }>({ text: "", picked: null });
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const typedNiche = niche.trim();
    const typedPlace = place.text.trim();
    if (typedNiche.length < 2 || typedPlace.length < 2) {
      setError("Type a niche and a city to see the preview.");
      return;
    }
    setError(null);
    setPreview((current) => ({
      niche: typedNiche,
      place: typedPlace,
      placeId: place.picked?.id ?? null,
      example: exampleFor(typedNiche),
      run: (current?.run ?? 0) + 1,
    }));
  }

  return (
    <section id="try" aria-labelledby="try-heading" className="scroll-mt-20 border-t">
      <Container className="grid items-center gap-10 py-16 md:py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="flex flex-col gap-6">
          <SectionHeading
            id="try-heading"
            eyebrow="Try it now"
            title="Where are your next clients?"
            description="Pick a niche and a city, and see what a Scout search there looks like. Searching is free when you sign up."
          />
          <form onSubmit={submit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="try-niche">Niche</Label>
              <Input
                id="try-niche"
                value={niche}
                onChange={(event) => setNiche(event.target.value)}
                placeholder="Dentists"
                maxLength={60}
                autoComplete="off"
                className="h-9"
              />
              <div role="group" aria-label="Suggested niches" className="flex flex-wrap gap-1.5">
                {SUGGESTED_NICHES.slice(0, 5).map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setNiche(suggestion)}
                    aria-pressed={niche === suggestion}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                      niche === suggestion && "border-brand bg-brand-subtle text-foreground",
                    )}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="try-location">City</Label>
              <LocationCombobox
                id="try-location"
                name="try-location"
                placeIdName="try-place-id"
                placeholder="Manchester, United Kingdom"
                inputClassName="h-9"
                onChange={(text, picked) => setPlace({ text, picked })}
              />
            </div>
            {error ? (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            ) : null}
            <Button type="submit" size="lg" className="w-fit active:scale-[0.97]">
              <Radar aria-hidden="true" /> Show me
            </Button>
          </form>
        </div>

        <div className="flex flex-col gap-4">
          <div className="scene relative isolate aspect-[4/3] w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-50">
            <CityMap key={`try-map-${preview?.run ?? 0}`} seed={(preview?.run ?? 0) + 11} />
            {preview ? <Pins key={`try-pins-${preview.run}`} seed={preview.run + 11} /> : null}
            <div className="absolute top-3 left-3 rounded-md bg-zinc-950/80 px-2.5 py-1.5 text-xs text-zinc-300">
              {preview ? (
                <>
                  Scout would search <span className="text-zinc-50">{preview.niche.toLowerCase()}</span> in{" "}
                  <span className="text-zinc-50">{preview.place}</span>
                </>
              ) : (
                "Your search will show here"
              )}
            </div>
            {preview ? (
              <div className="absolute right-3 bottom-3 w-[min(17rem,calc(100%-1.5rem))]">
                <LeadCard key={`try-card-${preview.run}`} scan={preview.example} />
              </div>
            ) : null}
          </div>
          <div aria-live="polite" className="flex min-h-16 flex-col gap-3">
            {preview ? (
              <>
                <p className="text-sm text-muted-foreground">
                  The card is an example from a real Scout report ({preview.example.search}). Sign up and Scout searches{" "}
                  {preview.place} for real, with every business&apos;s contacts and a ready pitch.
                </p>
                <Button asChild variant="brand" className="w-fit active:scale-[0.97]">
                  <Link href={routes.signup} onClick={() => saveOnboardingDraft(preview)}>
                    Get your {trialLeads} free leads <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
