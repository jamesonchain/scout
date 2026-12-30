import type { StepRunner } from "@/server/discovery/pipeline";
import { ALLOW_ALL, parseRobots } from "./checks/robots";
import { extractHtmlSignals } from "./html/signals";
import type { HtmlSignals, SiteFeature, SitePages } from "./types";

/** Scout waits a site's Crawl-delay between pages, up to this; a site that asks for longer gets no extra pages read. */
export const MAX_CRAWL_DELAY_S = 10;
/** A plain download with less text than this, and no form, was likely drawn by scripts, so Scout renders it instead. */
const SCRIPT_BUILT_WORDS = 80;

export type KeyPageDeps = {
  step: StepRunner;
  /** A plain download; free, so it is tried first. */
  fetchHtml: (url: string) => Promise<{ html: string; finalUrl: string } | null>;
  /** The site's robots.txt, or null when it has none or it didn't load (which allows everything). */
  fetchRobots: (origin: string) => Promise<string | null>;
  /** A rendered scrape for pages built by scripts; null without Context.dev. */
  render: ((url: string) => Promise<{ html: string; finalUrl: string; credits: number }>) | null;
  isPublicHost: (host: string) => Promise<boolean>;
  onCost: (operation: string, credits: number) => Promise<void>;
  sleep: (ms: number) => Promise<void>;
  now: () => Date;
};

const FEATURES: SiteFeature[] = ["contactForm", "phoneLink", "booking", "ordering", "quote"];
const sameSite = (a: string, b: string) => a.replace(/^www\./, "") === b.replace(/^www\./, "");
const pathOf = (url: URL) => `${url.pathname}${url.search}`;

/** What a page offers a visitor who wants to get in touch, book, order or ask for a quote. */
export function pageFeatures(signals: HtmlSignals): Record<SiteFeature, boolean> {
  return {
    contactForm: signals.forms.contactForms > 0,
    phoneLink: signals.phoneLinks.length > 0,
    booking: signals.booking.hasBookingLink,
    ordering: signals.ordering ?? false,
    quote: signals.quoteRequest,
  };
}

/** The homepage on its own, for scans that read no other page. */
export function homepageOnly(url: string, signals: HtmlSignals): SitePages {
  const has = pageFeatures(signals);
  const home = pathOf(new URL(url));
  return {
    checked: [home],
    // Scans from before Scout listed key pages only know whether a contact page was linked.
    unread: signals.keyLinks
      ? signals.keyLinks.map((link) => pathOf(new URL(link.url)))
      : signals.contactPageLink
        ? ["the contact page"]
        : [],
    found: Object.fromEntries(FEATURES.map((f) => [f, has[f] ? home : null])) as SitePages["found"],
  };
}

/**
 * Reads the key pages the homepage links to (contact, order, book, quote,
 * menu, services; at most 4, so 5 pages in all), on the same site only and
 * never one robots.txt asks bots to skip, until every feature has been
 * found. A plain download comes first; a page drawn by scripts is rendered
 * (1 Context.dev credit, recorded as scan_key_page). Each page is its own
 * step, so a retry never pays twice, and only what was found is kept, not
 * the page.
 */
export async function checkKeyPages(home: { url: string; signals: HtmlSignals }, deps: KeyPageDeps): Promise<SitePages> {
  const result = homepageOnly(home.url, home.signals);
  const links = home.signals.keyLinks ?? [];
  result.unread = [];
  // Booking, ordering and quotes are each a way to buy, so finding one is enough.
  const missing = () =>
    [
      result.found.contactForm === null,
      result.found.phoneLink === null,
      result.found.booking === null && result.found.ordering === null && result.found.quote === null,
    ].filter(Boolean);
  if (links.length === 0 || missing().length === 0) return result;

  const origin = new URL(home.url).origin;
  const host = new URL(home.url).hostname;
  const robotsText = await deps.step("robots", async () =>
    (await deps.isPublicHost(host)) ? deps.fetchRobots(origin).catch(() => null) : null,
  );
  const robots = robotsText ? parseRobots(robotsText) : ALLOW_ALL;
  const delayMs = (robots.crawlDelay ?? 0) * 1000;
  if (delayMs > MAX_CRAWL_DELAY_S * 1000) {
    result.unread = links.map((link) => pathOf(new URL(link.url)));
    return result;
  }

  for (const [index, link] of links.entries()) {
    const url = new URL(link.url);
    const path = pathOf(url);
    if (!sameSite(url.hostname, host)) continue;
    if (missing().length === 0) break;
    if (!robots.allows(path)) {
      result.unread.push(path);
      continue;
    }
    const read = await deps.step(`key-page-${index}`, async () => {
      if (delayMs > 0) await deps.sleep(delayMs);
      if (!(await deps.isPublicHost(url.hostname))) return null;
      const plain = await deps.fetchHtml(url.toString()).catch(() => null);
      if (plain && sameSite(new URL(plain.finalUrl).hostname, host)) {
        const signals = extractHtmlSignals(plain.html, plain.finalUrl, deps.now());
        if (signals.wordCount >= SCRIPT_BUILT_WORDS || signals.forms.contactForms > 0 || !deps.render) {
          return { path: pathOf(new URL(plain.finalUrl)), features: pageFeatures(signals) };
        }
      }
      if (!deps.render) return null;
      try {
        const rendered = await deps.render(url.toString());
        await deps.onCost("scan_key_page", rendered.credits);
        if (!sameSite(new URL(rendered.finalUrl).hostname, host)) return null;
        const signals = extractHtmlSignals(rendered.html, rendered.finalUrl, deps.now());
        return { path: pathOf(new URL(rendered.finalUrl)), features: pageFeatures(signals) };
      } catch {
        return null;
      }
    });
    if (!read) {
      result.unread.push(path);
      continue;
    }
    if (!result.checked.includes(read.path)) result.checked.push(read.path);
    for (const feature of FEATURES) {
      if (read.features[feature] && result.found[feature] === null) result.found[feature] = read.path;
    }
  }
  return result;
}
