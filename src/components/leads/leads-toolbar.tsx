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
  hasActiveFilters,
  LEAD_COLUMN_LABELS,
  LEAD_COLUMNS,
  type LeadsViewState,
  SCAN_FILTERS,
} from "@/lib/leads/view-state";

const ANY = "__any__";

const SCORE_FILTERS: { label: string; value: number | null }[] = [
  { label: "Any score", value: null },
  { label: "40 or more (warm)", value: 40 },
  { label: "70 or more (hot)", value: 70 },
];

/** Search, filters and column visibility for the leads table. */
export function LeadsToolbar({
  state,
  onChange,
  categories,
  searches,
  children,
}: {
  state: LeadsViewState;
  onChange: (next: LeadsViewState) => void;
  categories: string[];
  searches: { id: string; label: string }[];
  children?: React.ReactNode;
}) {
  const set = (patch: Partial<LeadsViewState>) => onChange({ ...state, ...patch });
  const filterCount =
    Number(state.scan !== "all") + Number(state.minScore !== null) + Number(state.category !== null) + Number(state.searchId !== null);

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
        <DropdownMenuContent align="start" className="w-60">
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
            value={String(state.minScore)}
            onValueChange={(v) => set({ minScore: v === "null" ? null : Number(v) })}
          >
            {SCORE_FILTERS.map((option) => (
              <DropdownMenuRadioItem key={String(option.value)} value={String(option.value)}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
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
        <Button
          variant="ghost"
          onClick={() => set({ query: "", scan: "all", minScore: null, category: null, searchId: null })}
        >
          <X aria-hidden="true" />
          Clear filters
        </Button>
      ) : null}

      <div className="ml-auto flex items-center gap-2">{children}</div>
    </div>
  );
}
