import { CATEGORY_ORDER, SCORE_CATEGORIES } from "@/config/score-categories";
import { matchNiche } from "@/config/niches";
import {
  BOOKING_ISSUE_CODE,
  BUSY_REVIEW_COUNT,
  DEFAULT_PAGES,
  FIX_FOR_CATEGORY,
  HOURS_PER_LOCATION,
  LARGER_BUSINESS_FACTOR,
  PAGES_BY_NICHE,
  PROFESSIONAL_GROUPS,
  QUOTE_ITEMS,
  type QuoteItemId,
} from "@/config/quote";
import type { CategoryScores } from "@/db/schema";
import { qualityTone } from "@/lib/score";

/** One line of a quote: hours priced at the rate, unless it has a fixed price. */
export type QuoteLine = {
  /** Stable within a quote, e.g. "fix_speed" or "extra_page:menu". */
  id: string;
  title: string;
  description: string;
  hours: number;
  /** A fixed price in minor units that replaces hours × rate; null to price by the hour. */
  priceCents: number | null;
};

export type ScopeInput = {
  hasWebsite: boolean;
  /** The completed scan's category scores; null before a scan. */
  categoryScores: CategoryScores | null;
  /** Codes of the scan's issues, e.g. "no_online_booking". */
  issueCodes: string[];
  searchedNiche: string | null;
  category: string | null;
  reviewCount: number | null;
  /** Branches of the business Scout knows about, 1 when it knows of no others. */
  locations: number;
};

export type SuggestedScope = {
  lines: QuoteLine[];
  /** Why the scope looks the way it does, in plain words: "Law firm: added a practice areas page and a more formal design." */
  reasons: string[];
};

/** Hours rounded to the nearest half hour, the way people estimate. */
export const roundHours = (hours: number) => Math.round(hours * 2) / 2;

const line = (itemId: QuoteItemId, overrides: Partial<QuoteLine> = {}): QuoteLine => {
  const item = QUOTE_ITEMS[itemId];
  return { id: itemId, title: item.title, description: item.description, hours: item.hours, priceCents: null, ...overrides };
};

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** "menu and gallery pages", "a practice areas page". */
function pageList(pages: string[]): string {
  const names = pages.map((p) => p.toLowerCase());
  if (names.length === 1) return `a ${names[0]} page`;
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)} pages`;
}

/**
 * The professional group a business belongs to (law, medical or finance), or
 * null. A niche Scout matched decides, so a "beauty clinic" found in a salon
 * search stays a salon; words like "law firm" only count when no niche matched.
 */
export function professionalGroup(nicheId: string | null, texts: (string | null)[]) {
  if (nicheId) return PROFESSIONAL_GROUPS.find((g) => g.niches.includes(nicheId)) ?? null;
  return PROFESSIONAL_GROUPS.find((g) => texts.some((t) => t && g.words.test(t))) ?? null;
}

/** The categories the audit found need work, biggest weight first. */
export function failingCategories(scores: CategoryScores | null) {
  if (!scores) return [];
  return CATEGORY_ORDER.filter((category) => {
    const score = scores[category];
    return typeof score === "number" && qualityTone(score) !== "good";
  });
}

/**
 * Turns a lead's audit into suggested line items, sized to the business.
 * No website: a starter site with pages for the business type, a contact
 * form, a map and basic SEO. A website: one fix for each area the audit
 * found weak. Professional services get a more formal design and the pages
 * their clients expect; busy or multi branch businesses get more design and
 * build time. Every addition says why.
 */
export function suggestScope(input: ScopeInput): SuggestedScope {
  const niche = matchNiche(input.searchedNiche ?? "") ?? matchNiche(input.category ?? "");
  const group = professionalGroup(niche?.id ?? null, [input.searchedNiche, input.category]);
  const lines: QuoteLine[] = [];
  const reasons: string[] = [];

  if (!input.hasWebsite) {
    lines.push(line("starter_site"));
    const nichePages = niche ? (PAGES_BY_NICHE[niche.id] ?? DEFAULT_PAGES) : DEFAULT_PAGES;
    const groupPages = (group?.pages ?? []).filter((p) => !nichePages.includes(p));
    for (const page of [...nichePages, ...groupPages]) {
      lines.push(line("extra_page", { id: `extra_page:${slug(page)}`, title: `${page} page` }));
    }
    lines.push(line("contact_form"), line("map"), line("basic_seo"));
    if (niche && PAGES_BY_NICHE[niche.id]) reasons.push(`${niche.label}: added ${pageList(nichePages)}.`);
    if (group) {
      lines.push(line("formal_design"), line("compliance_pages"));
      reasons.push(`${group.label}: added ${groupPages.length > 0 ? `${pageList(groupPages)}, ` : ""}a more formal design and policy pages.`);
    }
  } else {
    const failing = failingCategories(input.categoryScores);
    if (!input.categoryScores) {
      reasons.push("No scan yet: scan the website and Scout will suggest a fix for each weak area.");
    } else if (failing.length === 0) {
      reasons.push("The audit found no weak areas, so there are no fixes to suggest. Add the work you have in mind.");
    } else {
      for (const category of failing) lines.push(line(FIX_FOR_CATEGORY[category]));
      const named = failing.map((c) => `${SCORE_CATEGORIES[c].label.toLowerCase()} ${input.categoryScores![c]}`);
      reasons.push(`From the audit: a fix for each weak area (${named.join(", ")}).`);
    }
    if (input.issueCodes.includes(BOOKING_ISSUE_CODE)) {
      lines.push(line("fix_booking"));
      reasons.push("The site has no online booking: added it.");
    }
    if (group) {
      lines.push(line("formal_design"), line("compliance_pages"));
      reasons.push(`${group.label}: added a more formal design and policy pages.`);
    }
  }

  const busy = (input.reviewCount ?? 0) >= BUSY_REVIEW_COUNT;
  const branches = Math.max(1, Math.floor(input.locations));
  if (busy && !lines.some((l) => l.id === "fix_trust")) lines.push(line("reviews_section"));
  if (branches > 1) {
    lines.push(line("locations_page", { hours: QUOTE_ITEMS.locations_page.hours + HOURS_PER_LOCATION * branches }));
  }
  if (busy || branches > 1) {
    const percent = Math.round((LARGER_BUSINESS_FACTOR - 1) * 100);
    for (const l of lines) {
      const itemId = l.id.split(":")[0] as QuoteItemId;
      if (QUOTE_ITEMS[itemId]?.scales) l.hours = roundHours(l.hours * LARGER_BUSINESS_FACTOR);
    }
    const why = [
      busy ? `${input.reviewCount!.toLocaleString("en-US")} Google reviews` : null,
      branches > 1 ? `${branches} locations` : null,
    ].filter(Boolean);
    const added = [busy && lines.some((l) => l.id === "reviews_section") ? "a reviews section" : null, branches > 1 ? "a locations page" : null]
      .filter(Boolean)
      .join(" and ");
    reasons.push(`${why.join(" and ")}: a bigger business, so design and build hours are ${percent}% higher${added ? `, with ${added}` : ""}.`);
  }

  return { lines, reasons };
}
