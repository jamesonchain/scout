"use client";

import { Columns3, ListFilter, Search, X } from "lucide-react";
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

/** Search, filters and column visibility for the leads table. */
export function LeadsToolbar({
  state,
  onChange,
  categories,
  countries,
  searches,
  children,
}: {
  state: LeadsViewState;
  onChange: (next: LeadsViewState) => void;
  categories: string[];
  /** Country codes the workspace's leads are in. */
  countries: string[];
  searches: { id: string; label: string }[];
  children?: React.ReactNode;
}) {
  const set = (patch: Partial<LeadsViewState>) => onChange({ ...state, ...patch });
  const filterCount = activeFilterCount(state);
  const toggleHas = (kind: ContactFilter, on: boolean) =>
    set({ has: on ? [...state.has, kind] : state.has.filter((k) => k !== kind) });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <InputGroup className="w-full sm:w-64">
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

      {hasActiveFilters(state) ? (
        <Button variant="ghost" onClick={() => onChange(clearFilters(state))}>
          <X aria-hidden="true" />
          Clear filters
        </Button>
      ) : null}

      <div className="ml-auto flex items-center gap-2">{children}</div>
    </div>
  );
}
