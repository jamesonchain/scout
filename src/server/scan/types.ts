import type { KeyPageKind } from "@/config/site-signals";
import type { BrandColor, IssueCategory, IssueSeverity } from "@/db/schema";

/** Everything read from a page's HTML that the scoring engine needs. */
export type HtmlSignals = {
  title: string | null;
  metaDescription: string | null;
  lang: string | null;
  canonical: string | null;
  h1Count: number;
  hasDoctypeHtml5: boolean;
  viewport: {
    present: boolean;
    content: string | null;
    /** user-scalable=no or maximum-scale below 2 stops pinch zoom. */
    blocksZoom: boolean;
  };
  robotsNoindex: boolean;
  generator: string | null;
  jquery: { present: boolean; version: string | null };
  /** Tables used for page layout rather than data. */
  layoutTables: number;
  /** Deprecated tags and attributes such as font, center, marquee, bgcolor. */
  legacyMarkup: string[];
  usesFlash: boolean;
  ieConditionalComments: boolean;
  copyrightYear: number | null;
  images: { total: number; missingAlt: number };
  structuredDataTypes: string[];
  hasAggregateRating: boolean;
  hasAddress: boolean;
  forms: { total: number; contactForms: number };
  /** The page links to a contact page, where a form may be even if this page has none. */
  contactPageLink: boolean;
  phoneLinks: string[];
  emailLinks: string[];
  booking: { providers: string[]; hasBookingLink: boolean };
  /** A link or button to order online, or an ordering block. Missing on scans before it was read. */
  ordering?: boolean;
  quoteRequest: boolean;
  /**
   * Same-site pages the page links to where a form, booking, ordering or a
   * phone number usually lives (contact, order, book, menu, services,
   * quote), most useful first. Missing on scans before Scout read them.
   */
  keyLinks?: { url: string; kind: KeyPageKind }[];
  /**
   * Estimated top, in px on a 390px phone, of the first tap to call link
   * and the first booking, ordering or quote button; null when the page has
   * none Scout could place (src/server/scan/html/fold.ts).
   */
  phoneTop?: { phoneLink: number | null; action: number | null };
  reviews: { widgets: string[]; hasTestimonials: boolean };
  socials: { type: string; url: string }[];
  internalLinks: string[];
  mixedContent: string[];
  wordCount: number;
};

/** One PageSpeed Insights run, reduced to what Scout keeps. */
export type PageSpeedResult = {
  strategy: "mobile" | "desktop";
  finalUrl: string | null;
  lighthouseVersion: string | null;
  /** Category scores 0–100, null when the category was not requested. */
  scores: {
    performance: number | null;
    accessibility: number | null;
    bestPractices: number | null;
    seo: number | null;
  };
  metrics: {
    fcpMs: number | null;
    lcpMs: number | null;
    tbtMs: number | null;
    cls: number | null;
    speedIndexMs: number | null;
    ttfbMs: number | null;
    totalBytes: number | null;
  };
  /** Binary Lighthouse audits that failed, by audit id. */
  failedAudits: { id: string; title: string; displayValue: string | null }[];
};

export type SecurityResult = {
  /** The site loads over HTTPS with a valid certificate. */
  https: boolean;
  /** Visiting http:// ends on https://. Null when it could not be checked. */
  redirectsToHttps: boolean | null;
  finalUrl: string | null;
  error: string | null;
};

export type LinkCheckResult = {
  checked: number;
  broken: { url: string; status: number | null }[];
};

/** Brand data for the prospect, reduced from Context.dev's brand lookup. */
export type BrandData = {
  name: string | null;
  description: string | null;
  slogan: string | null;
  logoUrl: string | null;
  iconUrl: string | null;
  colors: BrandColor[];
  fonts: { name: string; usage?: string }[];
  socials: { type: string; url: string }[];
  email: string | null;
  phone: string | null;
  address: string | null;
};

/** What Scout looks for across a site's pages before it says the site has none. */
export type SiteFeature = "contactForm" | "phoneLink" | "booking" | "ordering" | "quote";

/**
 * The homepage and the key pages it links to, as Scout read them: up to 5
 * pages, same site only, never one robots.txt asks bots to skip.
 */
export type SitePages = {
  /** Paths Scout read, homepage first, like "/" and "/s/order". */
  checked: string[];
  /** Key pages the homepage links to that Scout couldn't read: robots.txt asked not to, or they didn't load. */
  unread: string[];
  /** The first checked page with each feature, as a path; null when none had it. */
  found: Record<SiteFeature, string | null>;
};

/** The input to the scoring engine: every check for one site. */
/** What a public listing (Google Maps, OpenStreetMap) says about the business, when Scout has it. */
export type ListingSignals = {
  rating: number | null;
  reviewCount: number | null;
};

export type ScanInput = {
  url: string;
  html: HtmlSignals | null;
  mobile: PageSpeedResult | null;
  desktop: PageSpeedResult | null;
  security: SecurityResult | null;
  links: LinkCheckResult | null;
  /** The scan date, so the copyright check is deterministic in tests. */
  now: Date;
  /** Reviews on the business's public listing; missing when no listing had them. */
  listing?: ListingSignals | null;
  /** The key pages Scout read beyond the homepage; missing when only the homepage was read. */
  pages?: SitePages | null;
};

export type IssueDraft = {
  code: string;
  category: IssueCategory;
  severity: IssueSeverity;
  title: string;
  description: string;
  fix: string;
  evidence?: Record<string, unknown>;
};

export type CategoryResult = {
  /** 0–100 quality, higher is better. Null when there was no data. */
  score: number | null;
  issues: IssueDraft[];
};

export type ScoreResult = {
  /** 0–100, higher means a weaker site and a better lead. */
  opportunityScore: number;
  /** Weighted site quality 0–100, the inverse of the Opportunity Score. */
  qualityScore: number;
  categoryScores: Partial<Record<IssueCategory, number>>;
  issues: IssueDraft[];
};
