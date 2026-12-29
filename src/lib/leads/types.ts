import type { DirectContacts, ReachChannel, ReachStatus } from "./reach";

export type ScanStatus = "queued" | "running" | "completed" | "failed";

/** One search that found a lead. */
export type LeadSearch = {
  searchId: string;
  niche: string;
  location: string;
  /** ISO timestamp the search was run. */
  searchedAt: string;
};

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
  /**
   * A phone, WhatsApp number and email to act on from the card. A business
   * with no website that isn't unlocked keeps only its listed phone.
   */
  direct: DirectContacts;
  /** Whether Scout found a channel, looked and found none, or hasn't looked yet. */
  reachStatus: ReachStatus;
  opportunityScore: number | null;
  /** Whether Scout can scan the website (a public web address), by the same rule as the scan itself. */
  scannable: boolean;
  /** Website health from the latest completed scan, 0 to 100, higher is better. Null before a scan or with no website. */
  health: number | null;
  scanStatus: ScanStatus | null;
  searchId: string | null;
  /** "Bakeries in Portland, OR" for the search that found the lead. */
  searchLabel: string | null;
  /**
   * Every search that found this business, latest first. A business is one
   * lead however many searches find it; the Leads page lists it once, under
   * the latest of them.
   */
  foundBy: LeadSearch[];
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
