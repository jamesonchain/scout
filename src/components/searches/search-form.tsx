"use client";

import { MapPin, Radar } from "lucide-react";
import { useActionState, useState } from "react";
import { startSearchAction } from "@/app/(app)/searches/actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NICHES, nicheHint } from "@/config/niches";
import { SUGGESTED_NICHES } from "@/config/onboarding";
import { DEFAULT_RADIUS_KM, RADIUS_OPTIONS_KM, WHOLE_AREA_KM } from "@/config/search";
import { cn } from "@/lib/utils";

/**
 * Niche, location and radius for a discovery search. Submitting starts the
 * search and opens it; validation and rate limit errors show inline.
 */
export function SearchForm({ defaults }: { defaults: { niche?: string | null; location?: string | null } }) {
  const [state, action] = useActionState(startSearchAction, null);
  const [niche, setNiche] = useState(defaults.niche ?? "");
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  return (
    <form action={action} noValidate className="flex flex-col gap-6">
      <FormField
        id="niche"
        label="Niche"
        hint={nicheHint(niche)}
        error={errors.niche}
      >
        <Input
          id="niche"
          name="niche"
          value={niche}
          onChange={(event) => setNiche(event.target.value)}
          maxLength={60}
          autoComplete="off"
          placeholder="Dentists"
          aria-invalid={errors.niche ? true : undefined}
          aria-describedby="niche-hint niche-error"
          list="niche-options"
        />
        <datalist id="niche-options">
          {NICHES.map((option) => (
            <option key={option.id} value={option.label} />
          ))}
        </datalist>
      </FormField>
      <div role="group" className="-mt-3 flex flex-wrap gap-1.5" aria-label="Suggested niches">
        {SUGGESTED_NICHES.map((suggestion) => (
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

      <div className="grid gap-6 sm:grid-cols-[1fr_10rem]">
        <FormField id="location" label="Location" hint="Anywhere in the world: a city, region or country, like Manchester, UK or Lagos, Nigeria." error={errors.location}>
          <div className="relative">
            <MapPin
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="location"
              name="location"
              defaultValue={defaults.location ?? ""}
              maxLength={100}
              autoComplete="address-level2"
              placeholder="Austin, TX"
              className="pl-8"
              aria-invalid={errors.location ? true : undefined}
              aria-describedby="location-hint location-error"
            />
          </div>
        </FormField>
        <FormField id="radiusKm" label="Radius" error={errors.radiusKm}>
          <Select name="radiusKm" defaultValue={String(DEFAULT_RADIUS_KM)}>
            <SelectTrigger id="radiusKm" className="w-full" aria-describedby="radiusKm-error">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RADIUS_OPTIONS_KM.map((km) => (
                <SelectItem key={km} value={String(km)}>
                  {km === WHOLE_AREA_KM ? (
                    "Whole area"
                  ) : (
                    <>
                      <span className="num">{km}</span> km
                    </>
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      {state && !state.ok && state.error ? (
        <p id="search-form-error" role="alert" className="rounded-md border border-danger/30 bg-danger-subtle px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-4 border-t pt-6">
        <p className="text-xs text-muted-foreground">Finding businesses is free. Credits are used when you audit one.</p>
        <SubmitButton>
          <Radar aria-hidden="true" />
          Find businesses
        </SubmitButton>
      </div>
    </form>
  );
}
