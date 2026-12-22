export type ScanStatus = "queued" | "running" | "completed" | "failed";

/** One row of the leads table: plain data, safe to send to the browser. */
export type LeadRow = {
  id: string;
  name: string;
  domain: string | null;
  website: string | null;
  category: string | null;
  city: string | null;
  region: string | null;
  rating: number | null;
  reviewCount: number | null;
  phone: string | null;
  email: string | null;
  opportunityScore: number | null;
  scanStatus: ScanStatus | null;
  searchId: string | null;
  /** "Bakeries in Portland, OR" for the search that found the lead. */
  searchLabel: string | null;
  /** ISO timestamp. */
  createdAt: string;
  unlocked: boolean;
};
