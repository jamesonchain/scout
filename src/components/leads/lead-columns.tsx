"use client";

import {
  columnVisibilityFeature,
  constructSortFn,
  createColumnHelper,
  createSortedRowModel,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
} from "@tanstack/react-table";
import { Star } from "lucide-react";
import Link from "next/link";
import { ReachIcons } from "@/components/leads/how-to-reach";
import { LeadFlags } from "@/components/leads/lead-flags";
import { OpportunityCell } from "@/components/leads/opportunity-cell";
import { Checkbox } from "@/components/ui/checkbox";
import { routes } from "@/config/routes";
import { formatNumber } from "@/lib/format";
import type { LeadRow } from "@/lib/leads/types";
import { LEAD_COLUMN_LABELS } from "@/lib/leads/view-state";

/** By score, then by review count: of two leads that score the same, the busier business comes first. */
const sortFn_opportunity = constructSortFn({
  ...sortFn_basic,
  sort: (a, b, rowA, rowB, columnId) =>
    sortFn_basic.sort(a, b, rowA, rowB, columnId) ||
    ((rowA.original as LeadRow).reviewCount ?? -1) - ((rowB.original as LeadRow).reviewCount ?? -1),
});

export const leadFeatures = tableFeatures({
  columnVisibilityFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic, opportunity: sortFn_opportunity },
});

const helper = createColumnHelper<typeof leadFeatures, LeadRow>();
const dash = <span className="text-muted-foreground">—</span>;
/** Never wraps: a long value is cut with an ellipsis and shown in full on hover. */
const OneLine = ({ value }: { value: string | null }) =>
  value ? (
    <span className="block truncate whitespace-nowrap" title={value}>
      {value}
    </span>
  ) : (
    dash
  );
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export const leadColumns = helper.columns([
  helper.display({
    id: "select",
    enableHiding: false,
    enableSorting: false,
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all leads"
        checked={table.getIsAllRowsSelected() ? true : table.getIsSomeRowsSelected() ? "indeterminate" : false}
        onCheckedChange={(value) => table.toggleAllRowsSelected(value === true)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Select ${row.original.name}`}
        checked={row.getIsSelected()}
        onClick={row.getToggleSelectedHandler()}
      />
    ),
  }),
  helper.accessor("name", {
    header: LEAD_COLUMN_LABELS.name,
    enableHiding: false,
    sortFn: "alphanumeric",
    cell: ({ row }) => (
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-2">
          <Link
            href={routes.lead(row.original.id)}
            className="truncate font-medium outline-none hover:underline focus-visible:underline"
          >
            {row.original.name}
          </Link>
          <LeadFlags
            noWebsite={!row.original.website}
            contactFound={row.original.contactFound}
            offNiche={row.original.offNiche}
            chain={row.original.chain}
            category={row.original.category}
          />
        </span>
        <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <span className="truncate">{row.original.website ? row.original.domain : "No website"}</span>
          <span aria-hidden="true">·</span>
          <ReachIcons channels={row.original.reach} status={row.original.reachStatus} />
        </span>
      </div>
    ),
  }),
  helper.accessor("opportunityScore", {
    header: LEAD_COLUMN_LABELS.opportunityScore,
    sortFn: "opportunity",
    sortUndefined: "last",
    sortDescFirst: true,
    cell: ({ row }) => (
      <OpportunityCell
        leadId={row.original.id}
        name={row.original.name}
        hasWebsite={Boolean(row.original.website)}
        scannable={row.original.scannable}
        score={row.original.opportunityScore}
        status={row.original.scanStatus}
      />
    ),
  }),
  helper.accessor("category", {
    header: LEAD_COLUMN_LABELS.category,
    sortFn: "alphanumeric",
    sortUndefined: "last",
    cell: ({ getValue }) => <OneLine value={getValue()} />,
  }),
  helper.accessor("city", {
    header: LEAD_COLUMN_LABELS.city,
    sortFn: "alphanumeric",
    sortUndefined: "last",
    cell: ({ getValue }) => <OneLine value={getValue()} />,
  }),
  helper.accessor("rating", {
    header: LEAD_COLUMN_LABELS.rating,
    sortFn: "basic",
    sortUndefined: "last",
    sortDescFirst: true,
    cell: ({ getValue, row }) => {
      const rating = getValue();
      const reviews = row.original.reviewCount;
      return rating === null ? (
        dash
      ) : (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
          <Star className="size-3.5 fill-warning text-warning" aria-hidden="true" />
          {rating.toFixed(1)}
          {reviews !== null ? (
            <span className="text-xs text-muted-foreground">
              ({formatNumber(reviews)}
              <span className="sr-only"> reviews</span>)
            </span>
          ) : null}
        </span>
      );
    },
  }),
  helper.accessor("reviewCount", {
    header: LEAD_COLUMN_LABELS.reviewCount,
    sortFn: "basic",
    sortUndefined: "last",
    sortDescFirst: true,
    cell: ({ getValue }) => {
      const count = getValue();
      return count === null ? dash : <span className="num">{formatNumber(count)}</span>;
    },
  }),
  helper.accessor("phone", {
    header: LEAD_COLUMN_LABELS.phone,
    enableSorting: false,
    cell: ({ getValue }) => {
      const phone = getValue();
      return phone ? (
        <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="whitespace-nowrap tabular-nums hover:underline">
          {phone}
        </a>
      ) : (
        dash
      );
    },
  }),
  helper.accessor("email", {
    header: LEAD_COLUMN_LABELS.email,
    enableSorting: false,
    cell: ({ getValue }) => getValue() ?? dash,
  }),
  helper.accessor("searchLabel", {
    id: "search",
    header: LEAD_COLUMN_LABELS.search,
    sortFn: "alphanumeric",
    sortUndefined: "last",
    cell: ({ getValue }) => <span className="text-muted-foreground">{getValue() ?? "Added manually"}</span>,
  }),
  helper.accessor("createdAt", {
    header: LEAD_COLUMN_LABELS.createdAt,
    sortFn: "alphanumeric",
    sortDescFirst: true,
    cell: ({ getValue }) => (
      <time dateTime={getValue()} className="num whitespace-nowrap text-muted-foreground">
        {dateFormat.format(new Date(getValue()))}
      </time>
    ),
  }),
]);
