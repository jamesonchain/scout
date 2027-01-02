"use client";

import { ChevronRight, Columns3, ListFilter, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { routes } from "@/config/routes";
import { Sheet, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import {
  activeFilterCount,
  CONTACT_FILTERS,
  type ContactFilter,
  clearFilters,
  DISTANCE_FILTERS_KM,
  hasActiveFilters,
  LEAD_COLUMN_LABELS,
  LEAD_COLUMNS,
  type LeadsViewState,
  SCAN_FILTERS,
  WEBSITE_FILTERS,
} from "@/lib/leads/view-state";
import { cn } from "@/lib/utils";

const ANY = "__any__";

const SCORE_FILTERS: { key: string; label: string; min: number | null; max: number | null }[] = [
  { key: "any", label: "Any score", min: null, max: null },
  { key: "hot", label: "70 or more (hot)", min: 70, max: null },
  { key: "warm", label: "40 to 69 (warm)", min: 40, max: 69 },
  { key: "cool", label: "Under 40", min: null, max: 39 },
];

const scoreKey = (state: LeadsViewState) =>
  SCORE_FILTERS.find((f) => f.min === state.minScore && f.max === state.maxScore)?.key ?? "custom";

const countryNames = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const countryName = (code: string) => countryNames?.of(code) ?? code;

function MobileFilterSheet({
  state,
  onChange,
  categories,
  countries,
  searches,
  resultCount,
}: {
  state: LeadsViewState;
  onChange: (next: LeadsViewState) => void;
  categories: string[];
  countries: string[];
  searches: { id: string; label: string }[];
  resultCount: number;
}) {
  const [picker, setPicker] = useState<string | null>(null);
  const set = (patch: Partial<LeadsViewState>) => onChange({ ...state, ...patch });
  const toggleHas = (kind: ContactFilter, checked: boolean) =>
    set({ has: checked ? [...state.has, kind] : state.has.filter((value) => value !== kind) });
  const score = scoreKey(state);
  const sorting = `${state.sorting[0]?.id ?? "opportunityScore"}:${state.sorting[0]?.desc ? "desc" : "asc"}`;
  const row = (key: string, label: string, value: string, content: React.ReactNode) => (
    <div key={key}>
      <button type="button" className="flex min-h-12 w-full items-center gap-3 border-b text-left" onClick={() => setPicker(picker === key ? null : key)}>
        <span className="flex-1 text-sm font-medium">{label}</span>
        <span className="max-w-[55%] truncate text-sm text-muted-foreground">{value}</span>
        <ChevronRight className={cn("size-4 shrink-0 text-muted-foreground transition-transform", picker === key && "rotate-90")} aria-hidden="true" />
      </button>
      {picker === key ? <div className="border-b bg-muted/30 py-1">{content}</div> : null}
    </div>
  );
  const option = (key: string, label: string, selected: boolean, onClick: () => void) => (
    <button type="button" key={key} onClick={onClick} className="flex min-h-11 w-full items-center justify-between px-3 text-left text-sm">
      <span>{label}</span>{selected ? <span className="text-brand">✓</span> : null}
    </button>
  );
  const sortOptions = [
    ["opportunityScore:desc", "Opportunity score"],
    ["createdAt:desc", "Newest added"],
    ["name:asc", "Business name"],
    ["rating:desc", "Rating"],
  ] as const;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Filter leads" className="relative size-10 shrink-0">
          <ListFilter aria-hidden="true" />
          {activeFilterCount(state) > 0 ? <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-brand-foreground">{activeFilterCount(state)}</span> : null}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        data-leads-filter-sheet=""
        className="h-[min(65dvh,36rem)] gap-0 rounded-t-2xl pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <SheetHeader className="flex-row items-center justify-between px-5 py-2">
          <SheetTitle className="text-lg">Filters</SheetTitle>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(clearFilters(state))}>Clear</Button>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5">
          {row("website", "Website", WEBSITE_FILTERS[state.website], Object.entries(WEBSITE_FILTERS).map(([value, label]) => option(value, label, state.website === value, () => { set({ website: value as LeadsViewState["website"] }); setPicker(null); })))}
          {row("contact", "Contact", state.has.length || state.reachableOnly ? "Filtered" : "Any", [
            ["reachable", "Has a way to reach them", state.reachableOnly, () => set({ reachableOnly: !state.reachableOnly })],
            ["contact", CONTACT_FILTERS.contact, state.has.includes("contact"), () => toggleHas("contact", !state.has.includes("contact"))],
            ["phone", CONTACT_FILTERS.phone, state.has.includes("phone"), () => toggleHas("phone", !state.has.includes("phone"))],
            ["email", CONTACT_FILTERS.email, state.has.includes("email"), () => toggleHas("email", !state.has.includes("email"))],
            ["social", CONTACT_FILTERS.social, state.has.includes("social"), () => toggleHas("social", !state.has.includes("social"))],
          ].map(([key, label, selected, onClick]) => option(String(key), String(label), Boolean(selected), onClick as () => void)))}
          {row("scan", "Scan", SCAN_FILTERS[state.scan], Object.entries(SCAN_FILTERS).map(([value, label]) => option(value, label, state.scan === value, () => { set({ scan: value as LeadsViewState["scan"] }); setPicker(null); })))}
          {row("score", "Opportunity score", SCORE_FILTERS.find((item) => item.key === score)?.label ?? "Custom range", SCORE_FILTERS.map((item) => option(item.key, item.label, score === item.key, () => { set({ minScore: item.min, maxScore: item.max }); setPicker(null); })))}
          {row("distance", "Distance", state.maxDistanceKm ? `Within ${state.maxDistanceKm} km` : "Any distance", [ANY, ...DISTANCE_FILTERS_KM.map(String)].map((value) => option(value, value === ANY ? "Any distance" : `Within ${value} km`, String(state.maxDistanceKm ?? ANY) === value, () => { set({ maxDistanceKm: value === ANY ? null : Number(value) }); setPicker(null); })))}
          {countries.length > 1 ? row("country", "Country", state.country ? countryName(state.country) : "Any country", [ANY, ...countries].map((value) => option(value, value === ANY ? "Any country" : countryName(value), (state.country ?? ANY) === value, () => { set({ country: value === ANY ? null : value }); setPicker(null); }))) : null}
          {categories.length > 0 ? row("category", "Category", state.category ?? "Any category", [ANY, ...categories].map((value) => option(value, value === ANY ? "Any category" : value, (state.category ?? ANY) === value, () => { set({ category: value === ANY ? null : value }); setPicker(null); }))) : null}
          {searches.length > 1 ? row("search", "Found by", state.searchId ? searches.find((search) => search.id === state.searchId)?.label ?? "Selected" : "Any search", [ANY, ...searches.map((search) => search.id)].map((value) => option(value, value === ANY ? "Any search" : searches.find((search) => search.id === value)?.label ?? value, (state.searchId ?? ANY) === value, () => { set({ searchId: value === ANY ? null : value }); setPicker(null); }))) : null}
          <div className="border-b py-2">
            <p className="mb-2 text-sm font-medium">Sort</p>
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Sort leads">
              {sortOptions.map(([value, label]) => <button type="button" key={value} onClick={() => { const [id, dir] = value.split(":"); onChange({ ...state, sorting: [{ id: id as LeadsViewState["sorting"][number]["id"], desc: dir === "desc" }], groupBySearch: false }); }} className={cn("min-h-9 shrink-0 rounded-full border px-3 text-xs", sorting === value && "border-brand bg-brand-subtle")}>{label}</button>)}
            </div>
          </div>
          <label className="flex min-h-12 items-center justify-between border-b text-sm font-medium">
            Group by search
            <input type="checkbox" checked={state.groupBySearch} onChange={(event) => onChange({ ...state, groupBySearch: event.target.checked })} className="size-5 accent-brand" />
          </label>
        </div>
        <SheetFooter className="border-t px-5 py-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
          <SheetClose asChild><Button type="button" variant="brand" className="w-full">Show {resultCount} leads</Button></SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/** Search, filters and column visibility for the leads table. */
export function LeadsToolbar({
  state,
  onChange,
  categories,
  countries,
  searches,
  children,
  mobileViews,
  onSelect,
  resultCount,
}: {
  state: LeadsViewState;
  onChange: (next: LeadsViewState) => void;
  categories: string[];
  /** Country codes the workspace's leads are in. */
  countries: string[];
  searches: { id: string; label: string }[];
  children?: React.ReactNode;
  mobileViews?: React.ReactNode;
  onSelect?: () => void;
  resultCount: number;
}) {
  const set = (patch: Partial<LeadsViewState>) => onChange({ ...state, ...patch });
  const filterCount = activeFilterCount(state);
  const toggleHas = (kind: ContactFilter, on: boolean) =>
    set({ has: on ? [...state.has, kind] : state.has.filter((k) => k !== kind) });

  return (
    <div className="flex flex-wrap items-center gap-2 max-md:flex-nowrap">
      <InputGroup className="w-full sm:w-64 max-md:min-w-0 max-md:flex-1">
        <InputGroupAddon>
          <Search aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label="Search leads"
          placeholder="Search leads…"
          value={state.query}
          maxLength={100}
          onChange={(e) => set({ query: e.target.value })}
        />
      </InputGroup>

      <div className="md:hidden flex items-center gap-1.5">
        <MobileFilterSheet state={state} onChange={onChange} categories={categories} countries={countries} searches={searches} resultCount={resultCount} />
        {mobileViews}
        <Button type="button" variant="ghost" className="h-10 px-2 text-sm font-medium" onClick={onSelect}>Select</Button>
        <Button asChild type="button" variant="ghost" size="icon" className="size-10" aria-label="New search">
          <Link href={routes.newSearch}><Plus aria-hidden="true" /></Link>
        </Button>
      </div>

      <div className="hidden md:block">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            <ListFilter aria-hidden="true" />
            Filter
            {filterCount > 0 ? <span className="num rounded-sm bg-muted px-1 text-xs">{filterCount}</span> : null}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-[min(70vh,36rem)] w-64 overflow-y-auto">
          <DropdownMenuLabel>Website</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={state.website} onValueChange={(v) => set({ website: v as LeadsViewState["website"] })}>
            {Object.entries(WEBSITE_FILTERS).map(([value, label]) => (
              <DropdownMenuRadioItem key={value} value={value}>
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Contact</DropdownMenuLabel>
          <DropdownMenuCheckboxItem
            checked={state.reachableOnly}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(checked) => set({ reachableOnly: checked === true })}
          >
            Has a way to reach them
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem
            checked={state.showChains}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(checked) => set({ showChains: checked === true })}
          >
            Show chains
          </DropdownMenuCheckboxItem>
          {(Object.entries(CONTACT_FILTERS) as [ContactFilter, string][]).map(([kind, label]) => (
            <DropdownMenuCheckboxItem
              key={kind}
              checked={state.has.includes(kind)}
              onSelect={(e) => e.preventDefault()}
              onCheckedChange={(checked) => toggleHas(kind, checked)}
            >
              {label}
            </DropdownMenuCheckboxItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Scan</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={state.scan} onValueChange={(v) => set({ scan: v as LeadsViewState["scan"] })}>
            {Object.entries(SCAN_FILTERS).map(([value, label]) => (
              <DropdownMenuRadioItem key={value} value={value}>
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Opportunity Score</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={scoreKey(state)}
            onValueChange={(v) => {
              const option = SCORE_FILTERS.find((f) => f.key === v);
              if (option) set({ minScore: option.min, maxScore: option.max });
            }}
          >
            {SCORE_FILTERS.map((option) => (
              <DropdownMenuRadioItem key={option.key} value={option.key}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Distance</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={String(state.maxDistanceKm ?? ANY)}
            onValueChange={(v) => set({ maxDistanceKm: v === ANY ? null : Number(v) })}
          >
            <DropdownMenuRadioItem value={ANY}>Any distance</DropdownMenuRadioItem>
            {DISTANCE_FILTERS_KM.map((km) => (
              <DropdownMenuRadioItem key={km} value={String(km)}>
                Within {km} km of the search
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          {countries.length > 1 ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Country</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={state.country ?? ANY} onValueChange={(v) => set({ country: v === ANY ? null : v })}>
                <DropdownMenuRadioItem value={ANY}>Any country</DropdownMenuRadioItem>
                {countries.map((code) => (
                  <DropdownMenuRadioItem key={code} value={code}>
                    {countryName(code)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </>
          ) : null}
          {categories.length > 0 ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Category</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={state.category ?? ANY}
                onValueChange={(v) => set({ category: v === ANY ? null : v })}
              >
                <DropdownMenuRadioItem value={ANY}>Any category</DropdownMenuRadioItem>
                {categories.slice(0, 12).map((category) => (
                  <DropdownMenuRadioItem key={category} value={category}>
                    {category}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </>
          ) : null}
          {searches.length > 1 ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Found by</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={state.searchId ?? ANY}
                onValueChange={(v) => set({ searchId: v === ANY ? null : v })}
              >
                <DropdownMenuRadioItem value={ANY}>Any search</DropdownMenuRadioItem>
                {searches.slice(0, 12).map((search) => (
                  <DropdownMenuRadioItem key={search.id} value={search.id}>
                    {search.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      </div>

      <div className="hidden md:block">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            <Columns3 aria-hidden="true" />
            Columns
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuLabel>Show columns</DropdownMenuLabel>
          {LEAD_COLUMNS.filter((id) => id !== "name").map((id) => (
            <DropdownMenuCheckboxItem
              key={id}
              checked={!state.hidden.includes(id)}
              onSelect={(e) => e.preventDefault()}
              onCheckedChange={(checked) =>
                set({ hidden: checked ? state.hidden.filter((h) => h !== id) : [...state.hidden, id] })
              }
            >
              {LEAD_COLUMN_LABELS[id]}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      </div>

      {hasActiveFilters(state) ? (
        <Button variant="ghost" onClick={() => onChange(clearFilters(state))}>
          <X aria-hidden="true" />
          Clear filters
        </Button>
      ) : null}

      <div className="ml-auto hidden items-center gap-2 md:flex">{children}</div>
    </div>
  );
}
