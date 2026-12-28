/**
 * The Opportunity Score of a lead: how worth pitching it is, 0 to 100. Three
 * parts, so leads spread out instead of bunching at the top:
 *
 * - Website (up to 60): how much the site needs work, from its scan, or a
 *   near maximum when the business has no website at all.
 * - Business (up to 25): how established it is, from its review count and
 *   rating. A busy, well reviewed business has customers to lose and money
 *   to spend; a rating from a handful of reviews counts for little.
 * - Reach (up to 15): how well it can be contacted. A person's email beats a
 *   shared inbox, which beats a phone number alone.
 *
 * Only a failing website at a busy, top rated business with a named email
 * scores 100. Pure, so the table, the profile and the tests agree.
 */

import type { CategoryScores } from "@/db/schema";
import { websiteHealth, websiteNeed } from "@/lib/scores/website-health";

export const OPPORTUNITY_WEIGHTS = { site: 60, business: 25, reach: 15 } as const;

/** How much a business with no website needs one, as a website score: close to the most there is. */
export const NO_WEBSITE_NEED = 92;

/** Reviews at which a business counts as fully established. */
export const ESTABLISHED_REVIEWS = 300;

/** Reviews needed before a rating is trusted in full; fewer pull it toward neutral. */
export const TRUSTED_RATING_REVIEWS = 20;

/** The best way found to reach the business, best first. */
export const REACH_LEVELS = ["named_email", "email", "phone", "form", "social", "none"] as const;
export type Reach = (typeof REACH_LEVELS)[number];

export const REACH_VALUE: Record<Reach, number> = {
  named_email: 1,
  email: 0.85,
  phone: 0.5,
  form: 0.35,
  social: 0.2,
  none: 0,
};

export const REACH_LABELS: Record<Reach, string> = {
  named_email: "A person's email",
  email: "A shared email inbox",
  phone: "Phone only",
  form: "Contact form only",
  social: "Social pages only",
  none: "No contact found yet",
};

/**
 * The website part's input for a lead: NO_WEBSITE_NEED without a website,
 * otherwise the need that follows from its website health (the same number
 * the lead page, report and PDF show), or null before a scan has scored it.
 */
export function leadSiteNeed(lead: { hasWebsite: boolean; categoryScores: CategoryScores | null | undefined }): number | null {
  if (!lead.hasWebsite) return NO_WEBSITE_NEED;
  const health = websiteHealth(lead.categoryScores);
  return health === null ? null : websiteNeed(health);
}

export type OpportunityInput = {
  /** 0–100: the scan's website opportunity, or NO_WEBSITE_NEED without a site. */
  siteNeed: number;
  rating: number | null;
  reviewCount: number | null;
  reach: Reach;
};

/** Points from each part; `total` is their sum, so a breakdown always adds up. */
export type OpportunityParts = { site: number; business: number; reach: number; total: number };

const unit = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);

/** 0–1 on a log scale: the first reviews say the most. Unknown counts as a little. */
export function reviewStrength(reviewCount: number | null): number {
  if (reviewCount === null) return 0.25;
  return unit(Math.log10(Math.max(0, reviewCount) + 1) / Math.log10(ESTABLISHED_REVIEWS + 1));
}

/** 0–1 from 3 stars (0) to 5 stars (1), pulled toward neutral (0.5) when few reviews back it. */
export function ratingStrength(rating: number | null, reviewCount: number | null): number {
  if (rating === null) return 0.5;
  const raw = unit((rating - 3) / 2);
  const trust = reviewCount === null ? 0.5 : unit(reviewCount / TRUSTED_RATING_REVIEWS);
  return 0.5 + (raw - 0.5) * trust;
}

export function opportunityParts({ siteNeed, rating, reviewCount, reach }: OpportunityInput): OpportunityParts {
  const site = Math.round(unit(siteNeed / 100) * OPPORTUNITY_WEIGHTS.site);
  const strength = 0.6 * reviewStrength(reviewCount) + 0.4 * ratingStrength(rating, reviewCount);
  const business = Math.round(strength * OPPORTUNITY_WEIGHTS.business);
  const reachPoints = Math.round(REACH_VALUE[reach] * OPPORTUNITY_WEIGHTS.reach);
  return { site, business, reach: reachPoints, total: site + business + reachPoints };
}

export function leadOpportunity(input: OpportunityInput): number {
  return opportunityParts(input).total;
}

/** What the reach part reads: the listing's email and phone, and contacts found on the site. */
export type ReachSignals = {
  email: string | null;
  phone: string | null;
  contacts: { kind: string; emailKind?: "role" | "named" | null; mxValid?: boolean | null }[];
  hasSocial: boolean;
};

/** The best way to reach a business. Emails whose domain takes no mail don't count. */
export function bestReach({ email, phone, contacts, hasSocial }: ReachSignals): Reach {
  const emails = contacts.filter((c) => c.kind === "email" && c.mxValid !== false);
  if (emails.some((c) => c.emailKind === "named")) return "named_email";
  if (email || emails.length > 0) return "email";
  if (phone || contacts.some((c) => c.kind === "phone" || c.kind === "whatsapp")) return "phone";
  if (contacts.some((c) => c.kind === "form")) return "form";
  if (hasSocial || contacts.some((c) => c.kind === "social")) return "social";
  return "none";
}
