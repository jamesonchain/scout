import type { ReachChannel, ReachStatus } from "./reach";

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
  /** ISO 3166-1 alpha-2, e.g. "GB". */
  countryCode: string | null;
  /** Distance from the centre of the search that found the lead, in km. */
  distanceKm: number | null;
  /** An email from the listing or the business's own site. */
  hasEmail: boolean;
  /** A phone or WhatsApp number from the listing or the site. */
  hasPhone: boolean;
  /** Any public social profile. */
  hasSocial: boolean;
  /** Some way to reach the business: email, phone, WhatsApp, an Instagram or Facebook page, or a contact form. */
  contactFound: boolean;
  /** Every channel found, in display order. */
  reach: ReachChannel[];
  /** Whether Scout found a channel, looked and found none, or hasn't looked yet. */
  reachStatus: ReachStatus;
  opportunityScore: number | null;
  scanStatus: ScanStatus | null;
  searchId: string | null;
  /** "Bakeries in Portland, OR" for the search that found the lead. */
  searchLabel: string | null;
  /** ISO timestamp. */
  createdAt: string;
  unlocked: boolean;
  /**
   * The listing's main category doesn't match the niche of the search that
   * found it (a travel agency in a real estate search). Hidden unless asked for.
   */
  offNiche: boolean;
  /** The chain or franchise this business is a branch of, or null when it is independent. */
  chain: string | null;
};
