import type { RedesignCopy } from "@/lib/reports/redesign-copy";
import { ensureContrastOnWhite, normalizeHex, parseHex, toHex } from "@/lib/color";
import type { MockupContent, MockupFacts, MockupLayout, MockupSectionKey } from "./types";

type LayoutStyle = {
  primary: string;
  accent: string;
  servicesTitle: string;
  ctaLabel: string;
  /** Sections in the order this kind of business is usually shown. */
  order: MockupSectionKey[];
};

/**
 * A layout and colors that suit each kind of business: warm for food,
 * rose for beauty, calm teal for health, a strong navy for trades, and so
 * on. The order puts first what a customer of that business looks for.
 */
export const LAYOUT_STYLES: Record<MockupLayout, LayoutStyle> = {
  food: { primary: "#9a3412", accent: "#fed7aa", servicesTitle: "Menu", ctaLabel: "See the menu", order: ["gallery", "services", "hours", "reviews", "about", "contact"] },
  beauty: { primary: "#9d174d", accent: "#fbcfe8", servicesTitle: "Treatments", ctaLabel: "Book an appointment", order: ["services", "gallery", "reviews", "hours", "about", "contact"] },
  health: { primary: "#0f766e", accent: "#ccfbf1", servicesTitle: "Services", ctaLabel: "Book an appointment", order: ["services", "about", "hours", "reviews", "contact", "gallery"] },
  trades: { primary: "#1e3a8a", accent: "#fdba74", servicesTitle: "What we do", ctaLabel: "Request a quote", order: ["services", "reviews", "about", "gallery", "contact", "hours"] },
  professional: { primary: "#334155", accent: "#c7d2fe", servicesTitle: "How we help", ctaLabel: "Book a consultation", order: ["services", "about", "reviews", "contact", "hours", "gallery"] },
  fitness: { primary: "#3f6212", accent: "#d9f99d", servicesTitle: "Classes", ctaLabel: "Book a class", order: ["services", "gallery", "hours", "reviews", "about", "contact"] },
  retail: { primary: "#6d28d9", accent: "#ddd6fe", servicesTitle: "What we sell", ctaLabel: "Visit the shop", order: ["gallery", "services", "hours", "reviews", "about", "contact"] },
  general: { primary: "#1d4ed8", accent: "#bfdbfe", servicesTitle: "Services", ctaLabel: "Get in touch", order: ["services", "about", "reviews", "hours", "gallery", "contact"] },
};

const LAYOUT_WORDS: [MockupLayout, RegExp][] = [
  ["food", /bak|caf[eé]|coffee|restaurant|pizz|\bbar\b|pub|food|cater|dessert|patisser|deli|takeaway|bistro|grill|kitchen|diner|sushi|burger/],
  ["beauty", /salon|hair|barber|beauty|nail|\bspa\b|lash|brow|make ?up|tattoo|wax|aesthetic/],
  ["health", /dent|clinic|doctor|physio|chiro|optic|optom|pharm|\bvet|therap|medic|health|surgery|orthodont|podiat|massage/],
  ["fitness", /gym|fitness|yoga|pilates|trainer|martial|crossfit|dance|boxing/],
  ["trades", /plumb|electric|roof|hvac|heating|build|construct|landscap|garden|clean|paint|carpent|locksmith|mov(er|ing)|handyman|pest|pool|mechanic|garage|auto|repair|glaz|fenc|floor|tile/],
  ["professional", /law|attorney|solicit|account|tax|insur|real estate|estate agent|realt|consult|financ|architect|marketing|agency/],
  ["retail", /shop|store|boutique|florist|jewel|gift|book|hardware|furniture|clothing/],
];

/** The layout for a business, from its listing category (and the niche it was found with). */
export function layoutFor(category: string | null, niche: string | null = null): MockupLayout {
  const text = `${category ?? ""} ${niche ?? ""}`.toLowerCase();
  return LAYOUT_WORDS.find(([, words]) => words.test(text))?.[0] ?? "general";
}

/** A brand color made safe for white text and buttons, or null when it isn't a color. */
function safeColor(hex: string | null | undefined): string | null {
  const rgb = parseHex(normalizeHex(hex ?? "") ?? "");
  return rgb ? toHex(ensureContrastOnWhite(rgb)) : null;
}

/** Shown where a fact is missing: the business fills it in. */
export const PLACEHOLDERS = {
  subheadline: (name: string) => `[A sentence about what makes ${name} special]`,
  serviceTitle: "[Service name]",
  serviceDescription: "[A short line about it]",
  about: (name: string) => `[A few lines about ${name}: who you are and what customers come to you for]`,
} as const;

const sections = (order: MockupSectionKey[]) => order.map((key) => ({ key, enabled: true }));

/**
 * An example homepage for a business with no website, from its listing
 * only. The name, category, city, hours, rating and photo are the
 * listing's; everything else (what makes them special, their services, an
 * about line) is a bracketed placeholder. Never a made up review, price or
 * service.
 */
export function exampleMockup(facts: MockupFacts, layout: MockupLayout): MockupContent {
  const style = LAYOUT_STYLES[layout];
  const category = facts.category?.trim() || null;
  const headline = category ? (facts.city ? `${category} in ${facts.city}` : category) : facts.businessName;
  return {
    headline,
    subheadline: PLACEHOLDERS.subheadline(facts.businessName),
    ctaLabel: facts.phone ? "Call now" : style.ctaLabel,
    primary: style.primary,
    accent: style.accent,
    layout,
    sections: sections(style.order),
    servicesTitle: style.servicesTitle,
    services: [1, 2, 3].map(() => ({ title: PLACEHOLDERS.serviceTitle, description: PLACEHOLDERS.serviceDescription })),
    about: PLACEHOLDERS.about(facts.businessName),
  };
}

/**
 * A mockup for a business with a website, from its redesign preview: the
 * same hero, services and trust line, in its brand color.
 */
export function redesignMockup(
  copy: RedesignCopy,
  brand: { primary: string | null; accent: string | null },
  facts: MockupFacts,
  layout: MockupLayout,
): MockupContent {
  const style = LAYOUT_STYLES[layout];
  return {
    headline: copy.headline,
    subheadline: copy.subheadline,
    ctaLabel: copy.ctaLabel,
    primary: safeColor(brand.primary) ?? style.primary,
    accent: normalizeHex(brand.accent ?? "") ?? style.accent,
    layout,
    sections: sections(style.order),
    servicesTitle: style.servicesTitle,
    services: copy.services.map((s) => ({ title: s.title, description: s.description })),
    about: copy.trustLine.trim() || PLACEHOLDERS.about(facts.businessName),
  };
}

/** "Rated 4.8 out of 5 from 212 Google reviews", only from the listing's own numbers. */
export function ratingLine(facts: Pick<MockupFacts, "rating" | "reviewCount" | "ratingSource">): string | null {
  if (facts.rating === null || facts.rating <= 0) return null;
  const from = facts.reviewCount ? ` from ${facts.reviewCount.toLocaleString("en-US")} ${facts.ratingSource ? `${facts.ratingSource} ` : ""}review${facts.reviewCount === 1 ? "" : "s"}` : "";
  return `Rated ${facts.rating.toFixed(1)} out of 5${from}`;
}
