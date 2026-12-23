import { parse, type HTMLElement } from "node-html-parser";
import {
  BOOKING_PROVIDERS,
  BOOKING_URL,
  BOOKING_WORDS,
  FORM_BUILDERS,
  QUOTE_WORDS,
  REVIEW_WIDGETS,
  SOCIAL_HOSTS,
  TESTIMONIAL_WORDS,
} from "@/config/site-signals";
import type { HtmlSignals } from "../types";
import { findCopyrightYear } from "./copyright";

/** A link to a contact page: /contact, /contact-us, /contact.html and so on. */
const CONTACT_PAGE_PATH = /\/contact(-us)?(\/|\.html?|\?|#|$)/i;
import { detectJquery } from "./jquery";

const LEGACY_TAGS = ["font", "center", "marquee", "blink", "frameset", "frame", "applet", "big", "tt", "strike"];
const LEGACY_ATTRIBUTES = ["bgcolor", "background", "align", "valign"] as const;
const MAX_INTERNAL_LINKS = 60;

function text(el: HTMLElement | null | undefined): string | null {
  const value = el?.text.replace(/\s+/g, " ").trim();
  return value ? value : null;
}

function attr(el: HTMLElement | null | undefined, name: string): string | null {
  const value = el?.getAttribute(name)?.trim();
  return value ? value : null;
}

function resolve(href: string, base: URL): URL | null {
  try {
    return new URL(href, base);
  } catch {
    return null;
  }
}

function sameSite(a: string, b: string) {
  return a.replace(/^www\./, "") === b.replace(/^www\./, "");
}

/** Viewport settings that stop pinch zoom. */
function blocksZoom(content: string | null): boolean {
  if (!content) return false;
  const value = content.toLowerCase().replace(/\s/g, "");
  if (/user-scalable=(no|0)/.test(value)) return true;
  const max = value.match(/maximum-scale=([\d.]+)/);
  return max ? Number(max[1]) < 2 : false;
}

/** A table with no header cells that wraps big blocks of the page. */
function isLayoutTable(table: HTMLElement): boolean {
  if (table.querySelector("th, caption, thead")) return false;
  const role = attr(table, "role");
  if (role === "presentation" || role === "none") return true;
  const nested = table.querySelector("table") !== null;
  const wide = /^(100%|[6-9]\d\d|1\d{3})$/.test(attr(table, "width") ?? "");
  const blocks = table.querySelectorAll("img, form, ul, nav, h1, h2, h3, p").length;
  return nested || (wide && blocks >= 3) || blocks >= 8;
}

function structuredData(root: HTMLElement) {
  const types = new Set<string>();
  let aggregateRating = false;
  let address = false;
  const visit = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== "object") return;
    const record = node as Record<string, unknown>;
    const type = record["@type"];
    for (const t of Array.isArray(type) ? type : [type]) {
      if (typeof t === "string") types.add(t);
    }
    if (record.aggregateRating || type === "AggregateRating") aggregateRating = true;
    if (record.address || type === "PostalAddress") address = true;
    Object.values(record).forEach(visit);
  };
  for (const script of root.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      visit(JSON.parse(script.textContent));
    } catch {
      // Invalid JSON-LD is common; skip it.
    }
  }
  return { types: [...types].sort(), aggregateRating, address };
}

function isContactForm(form: HTMLElement): boolean {
  const markup = `${form.getAttribute("class") ?? ""} ${form.getAttribute("id") ?? ""} ${form.getAttribute("action") ?? ""}`;
  if (FORM_BUILDERS.test(markup)) return true;
  if (form.querySelector('input[type="password"]')) return false;
  const fields = form.querySelectorAll("input, textarea, select").filter((f) => {
    const type = (f.getAttribute("type") ?? "text").toLowerCase();
    return !["hidden", "submit", "button", "checkbox", "radio", "search"].includes(type);
  });
  const hasMessage = form.querySelector("textarea") !== null;
  const hasContact = form.querySelector('input[type="email"], input[type="tel"], input[name*="email" i], input[name*="phone" i]') !== null;
  return fields.length >= 2 && (hasMessage || hasContact);
}

/** Reads every signal the scoring engine uses from one page's HTML. */
export function extractHtmlSignals(html: string, pageUrl: string, now: Date): HtmlSignals {
  const root = parse(html, { comment: true, blockTextElements: { script: true, style: true, noscript: true } });
  const base = new URL(pageUrl);
  const head = root.querySelector("head") ?? root;

  const viewportContent = attr(root.querySelector('meta[name="viewport" i]'), "content");
  const robots = attr(root.querySelector('meta[name="robots" i]'), "content") ?? "";

  const scriptSrcs = root.querySelectorAll("script[src]").map((s) => s.getAttribute("src") ?? "");
  const inlineScripts = root
    .querySelectorAll("script:not([src])")
    .map((s) => s.textContent)
    .join("\n");

  const images = root.querySelectorAll("img");
  const missingAlt = images.filter((img) => img.getAttribute("alt") === undefined).length;

  const legacyMarkup = new Set<string>();
  for (const tag of LEGACY_TAGS) {
    if (root.querySelector(tag)) legacyMarkup.add(`<${tag}>`);
  }
  for (const name of LEGACY_ATTRIBUTES) {
    const found = root.querySelectorAll(`body [${name}], body[${name}]`).some((el) => {
      // align and valign are still common on images in harmless ways.
      if ((name === "align" || name === "valign") && !["table", "td", "tr", "div", "p"].includes(el.tagName.toLowerCase())) return false;
      return true;
    });
    if (found) legacyMarkup.add(name);
  }

  const usesFlash =
    root.querySelectorAll("object, embed").some((el) => /\.swf|shockwave|flash/i.test(el.toString())) ||
    scriptSrcs.some((src) => /swfobject/i.test(src));

  const forms = root.querySelectorAll("form");
  const anchors = root.querySelectorAll("a[href]");
  const iframeSrcs = root.querySelectorAll("iframe[src]").map((f) => f.getAttribute("src") ?? "");

  const phoneLinks = new Set<string>();
  const emailLinks = new Set<string>();
  const internalLinks = new Set<string>();
  const socials = new Map<string, string>();
  let hasBookingLink = false;
  let quoteRequest = false;
  let contactPageLink = false;

  for (const a of anchors) {
    const href = (a.getAttribute("href") ?? "").trim();
    const label = `${a.text} ${a.getAttribute("title") ?? ""} ${a.getAttribute("aria-label") ?? ""}`.replace(/\s+/g, " ");
    if (BOOKING_WORDS.test(label) || BOOKING_URL.test(href)) hasBookingLink = true;
    if (QUOTE_WORDS.test(label)) quoteRequest = true;
    if (!/^(mailto|tel):/i.test(href) && (CONTACT_PAGE_PATH.test(href) || /^\s*contact( us)?\s*$/i.test(label))) {
      contactPageLink = true;
    }
    if (/^tel:/i.test(href)) {
      const number = decodeURIComponent(href.slice(4)).replace(/[^\d+]/g, "");
      if (number.length >= 7) phoneLinks.add(number);
      continue;
    }
    if (/^mailto:/i.test(href)) {
      const email = decodeURIComponent(href.slice(7).split("?")[0]).trim().toLowerCase();
      if (email.includes("@")) emailLinks.add(email);
      continue;
    }
    const url = resolve(href, base);
    if (!url || !/^https?:$/.test(url.protocol)) continue;
    if (sameSite(url.hostname, base.hostname)) {
      url.hash = "";
      if (internalLinks.size < MAX_INTERNAL_LINKS) internalLinks.add(url.toString());
      continue;
    }
    for (const [type, pattern] of Object.entries(SOCIAL_HOSTS)) {
      if (pattern.test(url.hostname) && url.pathname.length > 1 && !socials.has(type)) {
        socials.set(type, url.toString());
      }
    }
  }

  const buttons = root.querySelectorAll("button, input[type=submit], [role=button]").map((b) => b.text || b.getAttribute("value") || "");
  if (buttons.some((b) => BOOKING_WORDS.test(b))) hasBookingLink = true;
  if (buttons.some((b) => QUOTE_WORDS.test(b))) quoteRequest = true;

  const thirdParty = [...scriptSrcs, ...iframeSrcs, ...anchors.map((a) => a.getAttribute("href") ?? "")].join("\n");
  const classNames = root
    .querySelectorAll("[class]")
    .map((el) => el.getAttribute("class"))
    .join(" ");
  const bookingProviders = Object.entries(BOOKING_PROVIDERS)
    .filter(([, pattern]) => pattern.test(thirdParty))
    .map(([name]) => name);
  const reviewWidgets = Object.entries(REVIEW_WIDGETS)
    .filter(([, pattern]) => pattern.test(thirdParty) || pattern.test(classNames))
    .map(([name]) => name);

  const data = structuredData(root);
  for (const el of root.querySelectorAll("script, style, noscript, template")) el.remove();
  const bodyText = (root.querySelector("body") ?? root).text.replace(/\s+/g, " ");

  const mixedContent =
    base.protocol === "https:"
      ? root
          .querySelectorAll("img[src], script[src], iframe[src], link[rel=stylesheet][href], source[src]")
          .map((el) => el.getAttribute("src") ?? el.getAttribute("href") ?? "")
          .filter((src) => /^http:\/\//i.test(src))
          .slice(0, 10)
      : [];

  return {
    title: text(head.querySelector("title")),
    metaDescription: attr(root.querySelector('meta[name="description" i]'), "content"),
    lang: attr(root.querySelector("html"), "lang"),
    canonical: attr(root.querySelector('link[rel="canonical" i]'), "href"),
    h1Count: root.querySelectorAll("h1").length,
    hasDoctypeHtml5: /^\s*(<!--[\s\S]*?-->\s*)*<!doctype html>/i.test(html),
    viewport: { present: viewportContent !== null, content: viewportContent, blocksZoom: blocksZoom(viewportContent) },
    robotsNoindex: /noindex/i.test(robots),
    generator: attr(root.querySelector('meta[name="generator" i]'), "content"),
    jquery: detectJquery(scriptSrcs, inlineScripts),
    layoutTables: root.querySelectorAll("table").filter(isLayoutTable).length,
    legacyMarkup: [...legacyMarkup],
    usesFlash,
    ieConditionalComments: /<!--\[if (lt |lte )?IE/i.test(html),
    copyrightYear: findCopyrightYear(bodyText, now),
    images: { total: images.length, missingAlt },
    structuredDataTypes: data.types,
    hasAggregateRating: data.aggregateRating,
    hasAddress: data.address || root.querySelector("address") !== null,
    forms: { total: forms.length, contactForms: forms.filter(isContactForm).length },
    contactPageLink,
    phoneLinks: [...phoneLinks],
    emailLinks: [...emailLinks],
    booking: { providers: bookingProviders, hasBookingLink: hasBookingLink || bookingProviders.length > 0 },
    quoteRequest,
    reviews: { widgets: reviewWidgets, hasTestimonials: TESTIMONIAL_WORDS.test(bodyText) },
    socials: [...socials].map(([type, url]) => ({ type, url })),
    internalLinks: [...internalLinks],
    mixedContent,
    wordCount: bodyText.split(" ").filter(Boolean).length,
  };
}
