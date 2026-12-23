import { parse } from "node-html-parser";
import { FORM_BUILDERS } from "@/config/site-signals";
import { type SocialProfile, socialProfile, whatsappNumber } from "./socials";

/** Public business contacts found on one page of a business's website. */
export type PageContacts = {
  emails: { value: string; how: "mailto" | "text" }[];
  /** Digits with an optional leading +. */
  phones: string[];
  /** WhatsApp click to chat numbers, digits only. */
  whatsapp: string[];
  socials: SocialProfile[];
  /** True when the page has a form a visitor can send a message with. */
  contactForm: boolean;
  /** Owners or managers the page names, with the role it gives them. */
  people: { name: string; role: string }[];
  /** Same-site pages likely to list more contacts, best first. */
  candidates: string[];
};

const EMAIL = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,24}/gi;
/** Addresses in page text that are never the business's own: asset names, placeholders, vendors. */
const NOT_AN_EMAIL =
  /\.(png|jpe?g|gif|webp|svg|avif|js|css)$|@(example|domain|email|yourdomain|sentry|sentry-next\.wixpress|wixpress|godaddy)\.|^(name|your|you|user|email|someone)@/i;

/** Roles worth naming in a pitch: whoever owns or runs the business. */
const OWNER_ROLE =
  /\b(owner|co-?owner|founder|co-?founder|proprietor|principal|managing director|practice manager|office manager|general manager|managing partner|ceo|president)\b/i;
const NAME = /^(?:(?:Dr|Mr|Mrs|Ms|Miss|Prof)\.?\s+)?[A-Z][a-z'’-]+(?:\s+[A-Z][a-z'’-]+){1,3}$/;
/** Capitalised navigation and heading words that look like names but are not. */
const NOT_A_NAME = /\b(Our|Team|About|Contact|Home|Services|Meet|Book|Call|Visit|Opening|Hours|Privacy|Policy|Fees|Read|More|Learn|Get|Free|Quote|Leave|Review|Practice|Company|Limited|Ltd|Inc|LLC)\b/;
const INLINE_ROLE_FIRST =
  /\b(?:[Oo]wner|[Ff]ounder|[Pp]roprietor|[Mm]anaging [Dd]irector|[Pp]ractice [Mm]anager|[Gg]eneral [Mm]anager)\s*[:\-–—]\s*((?:(?:Dr|Mr|Mrs|Ms)\.?\s+)?[A-Z][a-z'’-]+(?:\s+[A-Z][a-z'’-]+){1,2})/g;
const FOUNDED_BY = /\b[Ff]ounded by\s+((?:(?:Dr|Mr|Mrs|Ms)\.?\s+)?[A-Z][a-z'’-]+(?:\s+[A-Z][a-z'’-]+){1,2})/g;

/** How likely a same-site link is to lead to more contacts: contact pages first, then team, then about. */
function candidateRank(path: string, label: string): number {
  if (path === "/" || /terms|privacy|polic|cookie|legal|career|job|blog|news|fees|price/i.test(path)) return 0;
  const text = `${path} ${label}`.toLowerCase();
  if (/contact|kontakt|get-in-touch|reach-us|impressum/.test(text)) return 3;
  if (/team|staff|meet|people|our-dentists|our-doctors/.test(text)) return 2;
  if (/about|who-we-are|our-story/.test(text)) return 1;
  return 0;
}

const MAX_PEOPLE = 3;
const MAX_CANDIDATES = 3;

function sameSite(a: string, b: string) {
  return a.replace(/^www\./, "") === b.replace(/^www\./, "");
}

function cleanPhone(raw: string): string | null {
  const value = decodeURIComponent(raw).replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15 ? value : null;
}

const BLOCK_END = /<(?:br|\/(?:p|div|li|h[1-6]|tr|td|th|dt|dd|section|article|header|footer|address|figcaption|blockquote|ul|ol|table|nav|aside|main))\b[^>]*>/gi;

/**
 * The page's visible text, one block per line, with a space between inline
 * elements so neighbouring words ("9605" and "mail@…") never run together.
 */
function pageText(html: string): string {
  const spaced = html.replace(BLOCK_END, "\n").replace(/<[^>]+>/g, " ");
  return parse(spaced).text;
}

/** "mail [at] example [dot] com" → "mail@example.com". */
function deobfuscate(text: string): string {
  return text.replace(/\s*[[(]\s*at\s*[\])]\s*/gi, "@").replace(/\s*[[(]\s*dot\s*[\])]\s*/gi, ".");
}

/** A name next to an owner role: "Dr Aman Bharti" above "Principal Dentist", or "Owner: Jane Doe". */
function findPeople(lines: string[], text: string): { name: string; role: string }[] {
  const people = new Map<string, string>();
  const add = (name: string, role: string) => {
    const clean = name.trim().replace(/\s+/g, " ");
    if (people.size < MAX_PEOPLE && NAME.test(clean) && !NOT_A_NAME.test(clean) && !people.has(clean)) {
      people.set(clean, role.trim().replace(/\s+/g, " "));
    }
  };
  lines.forEach((line, i) => {
    if (line.length > 50 || !OWNER_ROLE.test(line)) return;
    // A role reads like a name too ("Principal Dentist"), so the line above must not be a role itself.
    const before = lines[i - 1];
    if (before && NAME.test(before) && !OWNER_ROLE.test(before)) add(before, line);
  });
  for (const match of text.matchAll(INLINE_ROLE_FIRST)) add(match[1]!, match[0].split(/[:\-–—]/)[0]!);
  for (const match of text.matchAll(FOUNDED_BY)) add(match[1]!, "Founder");
  return [...people].map(([name, role]) => ({ name, role }));
}

/**
 * Pulls public business contacts from one page's HTML: emails (mailto links
 * and page text), phone and WhatsApp links, social profiles, whether it has a
 * contact form, owners or managers it names, and same-site pages likely to
 * list more. Pure, so it runs on recorded pages in tests.
 */
export function extractPageContacts(html: string, pageUrl: string): PageContacts {
  const base = new URL(pageUrl);
  const root = parse(html, { comment: false });
  const emails = new Map<string, "mailto" | "text">();
  const phones = new Set<string>();
  const whatsapp = new Set<string>();
  const socials = new Map<string, SocialProfile>();
  const candidates = new Map<string, number>();

  for (const a of root.querySelectorAll("a[href]")) {
    const href = (a.getAttribute("href") ?? "").trim();
    if (/^mailto:/i.test(href)) {
      const email = decodeURIComponent(href.slice(7).split("?")[0]!).trim().toLowerCase();
      if (EMAIL.test(email) && !NOT_AN_EMAIL.test(email)) emails.set(email, "mailto");
      EMAIL.lastIndex = 0;
      continue;
    }
    if (/^tel:/i.test(href)) {
      const phone = cleanPhone(href.slice(4));
      if (phone) phones.add(phone);
      continue;
    }
    const wa = whatsappNumber(href);
    if (wa) {
      whatsapp.add(wa);
      continue;
    }
    let url: URL;
    try {
      url = new URL(href, base);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(url.protocol)) continue;
    if (sameSite(url.hostname, base.hostname)) {
      url.hash = "";
      url.search = "";
      const rank = candidateRank(url.pathname, a.text);
      const key = url.toString();
      if (rank > 0 && key !== `${base.origin}${base.pathname}` && rank > (candidates.get(key) ?? 0)) candidates.set(key, rank);
      continue;
    }
    const profile = socialProfile(url.toString());
    if (profile && !socials.has(profile.type)) socials.set(profile.type, profile);
  }

  const contactForm =
    root.querySelectorAll("form").some((form) => {
      const fields = form.querySelectorAll("input:not([type=hidden]):not([type=submit]), textarea, select");
      const hasEmail = form.querySelectorAll("input[type=email], input[name*=mail i]").length > 0;
      return form.querySelector("textarea") !== null || (hasEmail && fields.length >= 3);
    }) ||
    root.querySelectorAll("iframe[src], [class], [id]").some((el) =>
      FORM_BUILDERS.test(`${el.getAttribute("src") ?? ""} ${el.getAttribute("class") ?? ""} ${el.getAttribute("id") ?? ""}`),
    );

  for (const el of root.querySelectorAll("script, style, noscript, template, svg")) el.remove();
  const text = deobfuscate(pageText(root.innerHTML));
  for (const match of text.matchAll(EMAIL)) {
    const email = match[0].toLowerCase().replace(/\.$/, "");
    if (!NOT_AN_EMAIL.test(email) && !emails.has(email)) emails.set(email, "text");
  }
  const lines = text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  return {
    emails: [...emails].map(([value, how]) => ({ value, how })),
    phones: [...phones],
    whatsapp: [...whatsapp],
    socials: [...socials.values()],
    contactForm,
    people: findPeople(lines, text),
    candidates: [...candidates]
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_CANDIDATES)
      .map(([url]) => url),
  };
}
