import { toCsv } from "@/lib/csv";
import type { LeadRow } from "./types";

const HEADERS = [
  "Business",
  "Website",
  "Opportunity Score",
  "Category",
  "City",
  "Region",
  "Rating",
  "Reviews",
  "Phone",
  "Email",
  "Found by",
  "Added",
];

/** The leads CSV export: one row per lead, scores blank until scanned. */
export function leadsToCsv(rows: LeadRow[]): string {
  return toCsv(
    HEADERS,
    rows.map((r) => [
      r.name,
      r.website,
      r.scanStatus === "completed" ? r.opportunityScore : null,
      r.category,
      r.city,
      r.region,
      r.rating,
      r.reviewCount,
      r.phone,
      r.email,
      r.searchLabel,
      r.createdAt.slice(0, 10),
    ]),
  );
}

/** "scout-leads-2026-06-15.csv" */
export function leadsCsvFilename(now: Date): string {
  return `scout-leads-${now.toISOString().slice(0, 10)}.csv`;
}
