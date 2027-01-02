"use client";

import { FlexRender, type Row, type RowSelectionState, type SortingState, useTable } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown, Rows3, SearchX } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { addLeadsToPipelineAction } from "@/app/(app)/pipeline/actions";
import { ScanWatcher } from "@/components/scans/scan-watcher";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { useElementWidth } from "@/hooks/use-element-width";
import { useReturnPosition } from "@/hooks/use-return-position";
import { useViewerClock } from "@/hooks/use-viewer-clock";
import { MAX_BULK_SCAN } from "@/config/scan";
import { scanCreditCost } from "@/lib/credits/scan-cost";
import { layoutColumns } from "@/lib/leads/column-widths";
import { dayCountLabel, groupLeadsBySearch } from "@/lib/leads/groups";
import type { LeadRow } from "@/lib/leads/types";
import {
  clearFilters,
  DEFAULT_VIEW,
  filterLeads,
  hiddenChainCount,
  hiddenOffNicheCount,
  hiddenUnreachableCount,
  type LeadColumnId,
  type LeadsViewState,
  type SavedLeadsView,
  viewFromSearchParams,
  viewToSearchParams,
} from "@/lib/leads/view-state";
import { cn } from "@/lib/utils";
import { leadColumns, leadFeatures } from "./lead-columns";
import { GroupedLeadCardList, LeadCardList } from "./lead-card-list";
import { LeadsBulkBar } from "./leads-bulk-bar";
import { LeadsSummary } from "./leads-summary";
import { LeadsToolbar } from "./leads-toolbar";
import { SearchGroupHeader } from "./search-group-header";
import { SavedViewsMenu } from "./saved-views-menu";

/**
 * The leads table: search, filters, sorting, column visibility, saved
 * views, bulk selection and bulk scan. Filtering runs on the
 * loaded rows so it is instant. By default leads are listed under the day
 * and the search that found them, each search folding away on its own;
 * sorting by a column switches to one flat list, and "Group by search"
 * brings the sections back.
 */
export function LeadsTable({
  rows,
  views,
}: {
  rows: LeadRow[];
  views: SavedLeadsView[];
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  // The view lives in the URL, so Back and links to this page bring it back.
  const [initial] = useState(() => viewFromSearchParams(new URLSearchParams(searchParams.toString())));
  const [state, setState] = useState<LeadsViewState>(initial.state);
  const [activeViewId, setActiveViewId] = useState<string | null>(initial.viewId);

  useEffect(() => {
    const query = viewToSearchParams(state, activeViewId).toString();
    if (query === window.location.search.replace(/^\?/, "")) return;
    window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
  }, [state, activeViewId, pathname]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [selectionMode, setSelectionMode] = useState(false);
  useEffect(() => () => {
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("scout:lead-selection-mode", { detail: false }));
  }, []);
  const setSelection = (active: boolean) => {
    setSelectionMode(active);
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("scout:lead-selection-mode", { detail: active }));
    if (!active) setRowSelection({});
  };

  const data = useMemo(() => filterLeads(rows, state), [rows, state]);
  const hiddenOffNiche = useMemo(() => hiddenOffNicheCount(rows, state), [rows, state]);
  const shownOffNiche = state.showOffNiche ? data.filter((r) => r.offNiche).length : 0;
  const hiddenChains = useMemo(() => hiddenChainCount(rows, state), [rows, state]);
  const shownChains = state.showChains ? data.filter((r) => r.chain).length : 0;
  const hiddenUnreachable = useMemo(() => hiddenUnreachableCount(rows, state), [rows, state]);
  const shownUnreachable = state.reachableOnly ? 0 : data.filter((r) => r.reachStatus === "none").length;
  const categories = useMemo(
    () => [...new Set(rows.map((r) => r.category).filter((c): c is string => Boolean(c)))].sort(),
    [rows],
  );
  const countries = useMemo(
    () => [...new Set(rows.map((r) => r.countryCode).filter((c): c is string => Boolean(c)))].sort(),
    [rows],
  );
  const searches = useMemo(() => {
    const seen = new Map<string, string>();
    for (const r of rows) {
      if (r.searchId && r.searchLabel) seen.set(r.searchId, r.searchLabel);
      for (const s of r.foundBy) seen.set(s.searchId, `${s.niche} in ${s.location}`);
    }
    return [...seen].map(([id, label]) => ({ id, label }));
  }, [rows]);
  const clock = useViewerClock();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const toggleCollapsed = (key: string) => setCollapsed((current) => ({ ...current, [key]: !current[key] }));
  // Back from a lead lands on the same spot: filters, sort and search are in the URL, folded sections are saved here.
  useReturnPosition<Record<string, boolean>>({
    list: "leads",
    extra: () => collapsed,
    restoreExtra: (saved) => {
      if (saved && typeof saved === "object") setCollapsed(saved);
    },
  });
  const frameRef = useRef<HTMLDivElement>(null);
  const available = useElementWidth(frameRef);
  const columnVisibility = useMemo(
    () => Object.fromEntries(state.hidden.map((id) => [id, false])),
    [state.hidden],
  );

  const table = useTable({
    features: leadFeatures,
    columns: leadColumns,
    data,
    getRowId: (row) => row.id,
    enableMultiSort: true,
    state: { sorting: state.sorting as SortingState, rowSelection, columnVisibility },
    // Sorting by a column lists every lead in one flat list; "Group by search" brings the sections back.
    onSortingChange: (updater) =>
      setState((current) => ({
        ...current,
        groupBySearch: false,
        sorting: (typeof updater === "function" ? updater(current.sorting as SortingState) : updater)
          .slice(0, 3)
          .map((s) => ({ id: s.id as LeadColumnId, desc: s.desc })),
      })),
    onRowSelectionChange: setRowSelection,
  });

  const changeState = (next: LeadsViewState) => {
    setState(next);
    setActiveViewId(null);
  };
  const applyView = (view: SavedLeadsView | null) => {
    setState(view?.state ?? DEFAULT_VIEW);
    setActiveViewId(view?.id || null);
    setRowSelection({});
  };

  const visibleIds = table.getHeaderGroups()[0]?.headers.map((h) => h.column.id) ?? [];
  const tableRows = table.getRowModel().rows;
  const days = state.groupBySearch ? groupLeadsBySearch(tableRows, (row) => row.original, clock) : null;
  const toggleRow = (id: string, value: boolean) =>
    setRowSelection((current) => {
      const next = { ...current };
      if (value) next[id] = true;
      else delete next[id];
      return next;
    });
  // Measured inside the frame's border, so this is exactly the room the columns have.
  const layout = layoutColumns(visibleIds, available);

  const selected = data.filter((r) => rowSelection[r.id]);
  const scannable = selected.filter((r) => r.scannable && r.scanStatus !== "queued" && r.scanStatus !== "running");
  const scanning = rows.some((r) => r.scanStatus === "queued" || r.scanStatus === "running");

  return (
    <div className="flex flex-col gap-4">
      <LeadsSummary rows={rows} state={state} onChange={changeState} />
      <LeadsToolbar
        state={state}
        onChange={changeState}
        categories={categories}
        countries={countries}
        searches={searches}
        resultCount={data.length}
        onSelect={() => setSelection(true)}
        mobileViews={<SavedViewsMenu compact views={views} state={state} activeViewId={activeViewId} onApply={applyView} />}
      >
        <Button
          variant="outline"
          aria-pressed={state.groupBySearch}
          onClick={() => changeState({ ...state, groupBySearch: !state.groupBySearch })}
          className="aria-pressed:bg-muted"
        >
          <Rows3 aria-hidden="true" />
          Group by search
        </Button>
        <SavedViewsMenu views={views} state={state} activeViewId={activeViewId} onApply={applyView} />
      </LeadsToolbar>

      {selectionMode || selected.length > 0 ? (
        <LeadsBulkBar
          count={selected.length}
          scannableIds={scannable.map((r) => r.id)}
          scanCost={scanCreditCost(scannable.slice(0, MAX_BULK_SCAN))}
          onClear={() => selectionMode ? setSelection(false) : setRowSelection({})}
          onAdd={async () => {
            const result = await addLeadsToPipelineAction(selected.map((row) => row.id));
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success(`${result.added} leads added to pipeline`);
            setSelection(false);
          }}
          onExport={() => { window.location.href = "/api/leads/export?format=sheets"; setSelection(false); }}
        />
      ) : null}

      {data.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No leads match"
          description="Try a different search or clear the filters to see every lead."
          action={
            <Button variant="outline" onClick={() => changeState(clearFilters(state))}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
        <div className="md:hidden">
          {days ? (
            <GroupedLeadCardList
              days={groupLeadsBySearch(tableRows.map((row) => row.original), (row) => row, clock)}
              collapsed={collapsed}
              onToggleGroup={toggleCollapsed}
              selected={rowSelection}
              onToggle={toggleRow}
              selectionMode={selectionMode}
              onLongPress={() => setSelection(true)}
            />
          ) : (
            <LeadCardList rows={tableRows.map((row) => row.original)} selected={rowSelection} onToggle={toggleRow} selectionMode={selectionMode} onLongPress={() => setSelection(true)} />
          )}
        </div>
        {/* When the columns fit, nothing scrolls sideways and the header sticks under the top bar;
            when they don't, the table scrolls inside its frame and the header stays put. */}
        <div ref={frameRef} className="hidden overflow-clip rounded-lg border md:block">
          <div className={cn("relative", !layout.fits && "overflow-x-auto")}>
            <table className="table-fixed text-sm" style={{ width: layout.total }}>
              <caption className="sr-only">
                Leads, {data.length} shown{days ? ", grouped by the day and search that found them" : ""}. Column headers
                with buttons can be sorted.
              </caption>
              <colgroup>
                {visibleIds.map((id) => (
                  <col key={id} style={{ width: layout.widths[id] }} />
                ))}
              </colgroup>
              <thead className="text-left text-xs text-muted-foreground">
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id}>
                    {group.headers.map((header) => {
                      const sorted = header.column.getIsSorted();
                      return (
                        <th
                          key={header.id}
                          scope="col"
                          aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                          className={cn(
                            "h-10 truncate border-b bg-muted px-3 font-medium whitespace-nowrap",
                            layout.fits && "sticky top-12 z-10",
                            header.column.id === "select" && "pr-0",
                          )}
                        >
                          {header.column.getCanSort() ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className="-mx-1 inline-flex items-center gap-1 rounded-sm px-1 py-0.5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                            >
                              <table.FlexRender header={header} />
                              {sorted === "asc" ? (
                                <ArrowUp className="size-3" aria-hidden="true" />
                              ) : sorted === "desc" ? (
                                <ArrowDown className="size-3" aria-hidden="true" />
                              ) : (
                                <ChevronsUpDown className="size-3 opacity-40" aria-hidden="true" />
                              )}
                            </button>
                          ) : (
                            <table.FlexRender header={header} />
                          )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              {days ? (
                days.map((day, dayIndex) => (
                  <Fragment key={day.key}>
                    <tbody>
                      <tr>
                        {/* The space above the label is padding, and the header sticks that much higher, so
                            the column headers cover the space and only the label shows under them. */}
                        <th
                          colSpan={visibleIds.length}
                          scope="colgroup"
                          className={cn(
                            "border-b border-foreground/15 bg-background px-4 pb-3 text-left font-normal",
                            dayIndex === 0 ? "pt-6" : "pt-10",
                            layout.fits && "sticky z-[5]",
                            layout.fits && (dayIndex === 0 ? "top-[4rem]" : "top-12"),
                          )}
                        >
                          <span className="text-2xl font-bold tracking-tight text-foreground">{day.label}</span>
                          <span className="ml-3 text-sm text-muted-foreground tabular-nums">{dayCountLabel(day)}</span>
                        </th>
                      </tr>
                    </tbody>
                    {day.searches.map((group) => {
                      const bodyId = `leads-${group.key.replace(/[^\w-]/g, "-")}`;
                      const folded = Boolean(collapsed[group.key]);
                      return (
                        <Fragment key={group.key}>
                          <tbody>
                            <tr className="border-b bg-muted/40">
                              <th colSpan={visibleIds.length} scope="rowgroup" className="h-12 pr-4 pl-8 text-left text-sm font-normal">
                                <SearchGroupHeader
                                  group={group}
                                  collapsed={folded}
                                  onToggle={() => toggleCollapsed(group.key)}
                                  controls={bodyId}
                                />
                              </th>
                            </tr>
                          </tbody>
                          <tbody id={bodyId} hidden={folded} className="stagger-in divide-y border-b">
                            {group.items.map((row) => (
                              <LeadTableRow key={row.id} row={row} />
                            ))}
                          </tbody>
                        </Fragment>
                      );
                    })}
                  </Fragment>
                ))
              ) : (
                <tbody className="stagger-in divide-y">
                  {tableRows.map((row) => (
                    <LeadTableRow key={row.id} row={row} />
                  ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
        </>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground" aria-live="polite">
        <p>
          <span className="tabular-nums">{data.length}</span> of <span className="tabular-nums">{rows.length}</span> leads
        </p>
        {hiddenOffNiche > 0 || (state.showOffNiche && shownOffNiche > 0) ? (
          <p>
            {state.showOffNiche ? (
              <>
                Showing <span className="tabular-nums">{shownOffNiche}</span> off niche{" "}
                {shownOffNiche === 1 ? "result" : "results"}.{" "}
              </>
            ) : (
              <>
                Hidden <span className="tabular-nums">{hiddenOffNiche}</span> off niche{" "}
                {hiddenOffNiche === 1 ? "result" : "results"}, listed under another trade.{" "}
              </>
            )}
            <button
              type="button"
              onClick={() => changeState({ ...state, showOffNiche: !state.showOffNiche })}
              className="font-medium text-foreground underline underline-offset-2 hover:text-brand focus-visible:outline-2 focus-visible:outline-ring"
            >
              {state.showOffNiche ? "Hide them" : "Show anyway"}
            </button>
          </p>
        ) : null}
        {hiddenChains > 0 || (state.showChains && shownChains > 0) ? (
          <p>
            {state.showChains ? (
              <>
                Showing <span className="tabular-nums">{shownChains}</span> chain{" "}
                {shownChains === 1 ? "branch" : "branches"}.{" "}
              </>
            ) : (
              <>
                Hidden <span className="tabular-nums">{hiddenChains}</span>{" "}
                {hiddenChains === 1 ? "chain or franchise branch" : "chain and franchise branches"}, which have their own
                marketing teams.{" "}
              </>
            )}
            <button
              type="button"
              onClick={() => changeState({ ...state, showChains: !state.showChains })}
              className="font-medium text-foreground underline underline-offset-2 hover:text-brand focus-visible:outline-2 focus-visible:outline-ring"
            >
              {state.showChains ? "Hide them" : "Show chains"}
            </button>
          </p>
        ) : null}
        {hiddenUnreachable > 0 || (!state.reachableOnly && shownUnreachable > 0) ? (
          <p>
            {state.reachableOnly ? (
              <>
                Hidden <span className="tabular-nums">{hiddenUnreachable}</span>{" "}
                {hiddenUnreachable === 1 ? "business" : "businesses"} with no way to reach them.{" "}
              </>
            ) : (
              <>
                Showing <span className="tabular-nums">{shownUnreachable}</span> with no way to reach them.{" "}
              </>
            )}
            <button
              type="button"
              onClick={() => changeState({ ...state, reachableOnly: !state.reachableOnly })}
              className="font-medium text-foreground underline underline-offset-2 hover:text-brand focus-visible:outline-2 focus-visible:outline-ring"
            >
              {state.reachableOnly ? "Show anyway" : "Hide them"}
            </button>
          </p>
        ) : null}
      </div>
      <ScanWatcher active={scanning} />
    </div>
  );
}

/** One lead in the table, the same in a search's section and in the flat list. */
function LeadTableRow({ row }: { row: Row<typeof leadFeatures, LeadRow> }) {
  return (
    <tr
      data-return-id={row.original.id}
      data-state={row.getIsSelected() ? "selected" : undefined}
      className="group transition-colors hover:bg-muted/40 data-[state=selected]:bg-brand/5"
    >
      {row.getVisibleCells().map((cell) => (
        <td key={cell.id} className={cn("h-14 overflow-hidden px-3 py-2", cell.column.id === "select" && "pr-0")}>
          <FlexRender cell={cell} />
        </td>
      ))}
    </tr>
  );
}
