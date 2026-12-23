import type { HtmlSignals, PageSpeedResult, ScanInput } from "../types";

/** Signals for a healthy modern site; tests override one thing at a time. */
export function healthySignals(overrides: Partial<HtmlSignals> = {}): HtmlSignals {
  return {
    title: "Bright Smile Dental | Family Dentist in Austin",
    metaDescription: "Gentle family dentistry in Austin, open six days a week.",
    lang: "en",
    canonical: "https://brightsmile.com/",
    h1Count: 1,
    hasDoctypeHtml5: true,
    viewport: { present: true, content: "width=device-width, initial-scale=1", blocksZoom: false },
    robotsNoindex: false,
    generator: null,
    jquery: { present: false, version: null },
    layoutTables: 0,
    legacyMarkup: [],
    usesFlash: false,
    ieConditionalComments: false,
    copyrightYear: 2026,
    images: { total: 10, missingAlt: 0 },
    structuredDataTypes: ["Dentist", "PostalAddress"],
    hasAggregateRating: true,
    hasAddress: true,
    forms: { total: 1, contactForms: 1 },
    contactPageLink: true,
    phoneLinks: ["+15125550100"],
    emailLinks: ["hello@brightsmile.com"],
    booking: { providers: ["Calendly"], hasBookingLink: true },
    quoteRequest: false,
    reviews: { widgets: ["Google Reviews"], hasTestimonials: true },
    socials: [{ type: "instagram", url: "https://instagram.com/brightsmile" }],
    internalLinks: ["https://brightsmile.com/about"],
    mixedContent: [],
    wordCount: 800,
    ...overrides,
  };
}

/** A fast PageSpeed run; tests override scores or metrics. */
export function fastPageSpeed(
  strategy: "mobile" | "desktop",
  overrides: {
    scores?: Partial<PageSpeedResult["scores"]>;
    metrics?: Partial<PageSpeedResult["metrics"]>;
    failedAudits?: PageSpeedResult["failedAudits"];
  } = {},
): PageSpeedResult {
  return {
    strategy,
    finalUrl: "https://brightsmile.com/",
    lighthouseVersion: "13.0.0",
    scores: {
      performance: 95,
      accessibility: strategy === "mobile" ? 96 : null,
      bestPractices: strategy === "mobile" ? 100 : null,
      seo: strategy === "mobile" ? 100 : null,
      ...overrides.scores,
    },
    metrics: {
      fcpMs: 900,
      lcpMs: 1500,
      tbtMs: 50,
      cls: 0.01,
      speedIndexMs: 1200,
      ttfbMs: 200,
      totalBytes: 900_000,
      ...overrides.metrics,
    },
    failedAudits: overrides.failedAudits ?? [],
  };
}

export const failed = (id: string, displayValue: string | null = null) => ({ id, title: id, displayValue });

/** A complete input for a healthy site scanned in mid 2026. */
export function healthyInput(overrides: Partial<ScanInput> = {}): ScanInput {
  return {
    url: "https://brightsmile.com/",
    html: healthySignals(),
    mobile: fastPageSpeed("mobile"),
    desktop: fastPageSpeed("desktop"),
    security: { https: true, redirectsToHttps: true, finalUrl: "https://brightsmile.com/", error: null },
    links: { checked: 12, broken: [] },
    now: new Date("2026-06-15T00:00:00Z"),
    ...overrides,
  };
}
