"use client";

import { MapPin } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { MIN_QUERY_LENGTH } from "@/lib/places/normalize";
import { countryFlag, type Place, placeLabel } from "@/lib/places/rank";
import { cn } from "@/lib/utils";

/** Pause after the last keystroke before asking for suggestions. */
const DEBOUNCE_MS = 150;

/** Answers already fetched in this tab, so going back over a prefix is instant. */
const answers = new Map<string, Place[]>();

const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ");

async function fetchPlaces(q: string, signal: AbortSignal): Promise<Place[]> {
  const cached = answers.get(q);
  if (cached) return cached;
  const response = await fetch(`/api/places?q=${encodeURIComponent(q)}`, { signal });
  if (!response.ok) throw new Error(`places ${response.status}`);
  const { places } = (await response.json()) as { places: Place[] };
  answers.set(q, places);
  return places;
}

type Status = "idle" | "loading" | "done" | "error";

export type LocationComboboxProps = {
  id: string;
  /** Name of the text input the form submits. */
  name?: string;
  /** Name of the hidden input holding the picked city's id, empty when none was picked. */
  placeIdName?: string;
  defaultValue?: string;
  defaultPlaceId?: number | null;
  placeholder?: string;
  autoFocus?: boolean;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  /** Extra classes for the text input, e.g. its height. */
  inputClassName?: string;
  /** Called on every change: the text, and the city when one was picked. */
  onChange?: (text: string, place: Place | null) => void;
};

/**
 * Location field with city suggestions as you type: "man" offers
 * Manchester, England, United Kingdom and Manchester, New Hampshire, United
 * States. Picking one fills the field and stores the city's id, so the
 * search runs on its coordinates. Typing anything else clears the pick and
 * the text is resolved when the search starts.
 *
 * Follows the ARIA combobox pattern: focus stays in the input, arrow keys
 * move through the list, Enter picks, Escape closes.
 */
export function LocationCombobox({
  id,
  name = "location",
  placeIdName = "placeId",
  defaultValue = "",
  defaultPlaceId = null,
  placeholder = "Manchester, United Kingdom",
  autoFocus,
  invalid,
  describedBy,
  className,
  inputClassName,
  onChange,
}: LocationComboboxProps) {
  const listId = useId();
  const [text, setText] = useState(defaultValue);
  const [placeId, setPlaceId] = useState<number | null>(defaultPlaceId);
  const [places, setPlaces] = useState<Place[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const anchorRef = useRef<HTMLDivElement>(null);
  const blurTimer = useRef<number | undefined>(undefined);

  const query = normalize(text);
  const searching = placeId === null && query.length >= MIN_QUERY_LENGTH;

  useEffect(() => {
    if (!searching) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setStatus("loading");
      fetchPlaces(query, controller.signal)
        .then((found) => {
          setPlaces(found);
          setActive(found.length > 0 ? 0 : -1);
          setStatus("done");
        })
        .catch((error: unknown) => {
          if ((error as Error).name !== "AbortError") setStatus("error");
        });
    }, answers.has(query) ? 0 : DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, searching]);

  useEffect(() => () => window.clearTimeout(blurTimer.current), []);

  const expanded = open && searching && status !== "idle";

  function change(next: string) {
    setText(next);
    setPlaceId(null);
    setOpen(true);
    onChange?.(next, null);
  }

  function pick(place: Place) {
    const label = placeLabel(place);
    setText(label);
    setPlaceId(place.id);
    setOpen(false);
    setActive(-1);
    onChange?.(label, place);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!searching) return;
      event.preventDefault();
      if (!expanded) {
        setOpen(true);
        return;
      }
      if (places.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + step + places.length) % places.length);
    } else if (event.key === "Enter") {
      const place = places[active];
      if (expanded && place) {
        // Pick instead of submitting the form.
        event.preventDefault();
        pick(place);
      }
    } else if (event.key === "Escape") {
      if (expanded) {
        event.preventDefault();
        setOpen(false);
      }
    }
  }

  const activeId = expanded && active >= 0 ? `${listId}-${active}` : undefined;
  const announcement = !expanded
    ? ""
    : status === "loading"
      ? "Looking up cities"
      : status === "error"
        ? "City suggestions are unavailable"
        : places.length === 0
          ? "No matching city"
          : `${places.length} ${places.length === 1 ? "city" : "cities"} found. Use the arrow keys to choose.`;

  return (
    <Popover open={expanded} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div ref={anchorRef} className={cn("relative", className)}>
          <MapPin
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id={id}
            name={name}
            value={text}
            onChange={(event) => change(event.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => setOpen(true)}
            onBlur={() => {
              // Let a tap on a suggestion land before the list closes.
              blurTimer.current = window.setTimeout(() => setOpen(false), 150);
            }}
            maxLength={100}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            autoFocus={autoFocus}
            placeholder={placeholder}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={expanded}
            aria-controls={listId}
            aria-activedescendant={activeId}
            aria-invalid={invalid ? true : undefined}
            aria-describedby={describedBy}
            className={cn("pr-8 pl-8", inputClassName)}
          />
          {status === "loading" && searching ? (
            <Spinner className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground" />
          ) : null}
          <input type="hidden" name={placeIdName} value={placeId ?? ""} />
          <span className="sr-only" aria-live="polite">
            {announcement}
          </span>
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-64 gap-0 p-1"
        // Focus stays in the input: the list is driven from the keyboard there.
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (anchorRef.current?.contains(event.target as Node)) event.preventDefault();
        }}
      >
        <ul id={listId} role="listbox" aria-label="Matching cities" className="flex flex-col">
          {places.map((place, index) => (
            <li
              key={place.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // Keep focus in the input so the tap below lands.
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setActive(index)}
              onClick={() => pick(place)}
              className={cn(
                "flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                index === active && "bg-muted",
              )}
            >
              <span aria-hidden="true" className="text-base leading-none">
                {countryFlag(place.countryCode)}
              </span>
              <span className="min-w-0 truncate">
                <span className="font-medium">{place.name}</span>
                <span className="text-muted-foreground">
                  {placeLabel(place).slice(place.name.length)}
                </span>
              </span>
            </li>
          ))}
        </ul>
        {status === "loading" && places.length === 0 ? (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">Looking up cities…</p>
        ) : null}
        {status === "done" && places.length === 0 ? (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">
            No matching city. You can still search a region or country by name.
          </p>
        ) : null}
        {places.length > 0 ? (
          <p className="mt-1 border-t px-2 pt-1.5 pb-0.5 text-[11px] text-muted-foreground">
            City data ©{" "}
            <a
              href="https://www.geonames.org/"
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
              className="underline underline-offset-2 hover:text-foreground"
            >
              GeoNames
            </a>
            , CC BY 4.0
          </p>
        ) : null}
        {status === "error" ? (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">
            Suggestions are unavailable right now. You can still type the place and search.
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
