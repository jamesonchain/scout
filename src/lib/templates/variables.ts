import type { TemplateValues } from "./fill";
import { matchNiche } from "@/config/niches";
import type { TemplateTone } from "@/config/templates";
import type { SenderProfile } from "@/lib/outreach/sender";

/** The parts of a scan issue a template quotes. */
export type TemplateIssue = { category: string; description: string };

export type TemplateLead = {
  name: string;
  city: string | null;
  category: string | null;
  rating: number | null;
  reviewCount: number | null;
  hasWebsite: boolean;
  /** Where Scout found the business: "context_dev", "google_places", "osm" or "manual". */
  source?: string | null;
};

export type TemplateInput = {
  lead: TemplateLead;
  /** What the lead was found with, like "dentist" or "Hair salons". */
  searchedNiche: string | null;
  /** Issues to pitch, most important first (from pickPitchIssues). */
  issues: TemplateIssue[];
  /** Website health from the scan (websiteHealth), the number the report shows; null without a scan or a website. */
  health?: number | null;
  reportUrl: string | null;
  sender: SenderProfile;
  senderAddress: string | null;
};

/** Lowercases words for use mid sentence, keeping acronyms like HVAC. */
function midSentence(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .map((word) => (word.length > 1 && word === word.toUpperCase() ? word : word.toLowerCase()))
    .join(" ");
}

/** The niche as it reads in "I searched for {niche} in {city}": plural and lowercase. */
export function nicheForTemplate(searched: string | null, category: string | null): string | null {
  const typed = searched?.trim() || category?.trim();
  if (!typed) return null;
  const niche = matchNiche(typed);
  return midSentence(niche ? niche.label : typed);
}

/** An issue's first sentence, ready to follow "One thing stood out:". */
export function issueClause(description: string): string {
  const first = description.trim().split(/(?<=[.!?])\s+/)[0] ?? "";
  const clause = first.replace(/[.!?]+$/, "");
  const startsWithAcronym = /^[A-Z]{2,}/.test(clause);
  return startsWithAcronym ? clause : clause.charAt(0).toLowerCase() + clause.slice(1);
}

/** Used when the listing has no city or niche, so a sentence still reads true: "dentists in your area". */
export const CITY_FALLBACK = "your area";
export const NICHE_FALLBACK = "local businesses";
/** What the sender does when they haven't said: true of anyone pitching with Scout, and keeps the report link's paragraph. */
export const SERVICE_FALLBACK = "help local businesses with their websites";

const STRONG_RATING = 4;
const STRONG_REVIEW_COUNT = 10;

/** Where a business was found, as a message says it: "I found Bella Salon on Google Maps". Null when the person added it. */
export function foundOn(source: string | null | undefined): string | null {
  if (source === "context_dev" || source === "google_places") return "on Google Maps";
  if (source === "osm") return "online";
  return null;
}

/** "a web designer", "an SEO specialist": the article a role is said with. */
export function withArticle(role: string): string {
  const bare = role.trim().replace(/^(a|an)\s+/i, "");
  const first = bare.split(/\s+/)[0] ?? "";
  const acronym = first.length > 1 && first === first.toUpperCase();
  const vowelSound = acronym ? /^[AEFHILMNORSX]/.test(first) : /^[aeiou]/i.test(first);
  return `${vowelSound ? "an" : "a"} ${bare}`;
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name.trim();

const sameCity = (a: string | null, b: string | null) => Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());

/**
 * Who the sender is, the way a person says it: "I'm Ada, a web designer
 * here in Lagos" (Friendly, first name) or "My name is Ada Obi, a web
 * designer here in Lagos" (Formal, full name). A role comes before a studio,
 * and the city is left out with compact, to fit a message. Null without a name.
 */
export function senderIntro(
  sender: Pick<SenderProfile, "name" | "role" | "studioName" | "city">,
  tone: TemplateTone,
  leadCity: string | null,
  options: { compact?: boolean } = {},
): string | null {
  const name = sender.name?.trim();
  if (!name) return null;
  const who = tone === "friendly" || options.compact ? firstName(name) : name;
  const role = sender.role?.trim();
  const studio = sender.studioName?.trim();
  const what = role ? `, ${withArticle(role)}` : studio ? ` from ${studio}` : "";
  const city = sender.city?.trim();
  const where = city && !options.compact ? `${sameCity(city, leadCity) ? " here" : ""} in ${city}` : "";
  return `${tone === "friendly" ? "I'm" : "My name is"} ${who}${what}${where}`;
}

/** The pitch for a message, naming where the business was found: "I found Bella Salon on Google Maps and …". */
function messagePitch(lead: TemplateLead, reportUrl: string | null, tone: TemplateTone, found: string | null): string {
  const foundIt = `I found ${lead.name.trim()}${found ? ` ${found}` : ""}`;
  if (tone === "formal") {
    if (!lead.hasWebsite) return `${foundIt} but could not find a website. I would be glad to prepare a free mock up of one. Would that be of interest?`;
    if (reportUrl) return `${foundIt} and prepared a free website review: ${reportUrl} Would it be useful?`;
    return `${foundIt} and have a few suggestions for your website. May I send them over?`;
  }
  if (!lead.hasWebsite) return `${foundIt} but couldn't see a website. I could make you a free mock up of one, so you can see how it would look. Interested?`;
  if (reportUrl) return `${foundIt} and made you a free website review: ${reportUrl} Worth a look?`;
  return `${foundIt} and have a few quick ideas for your website. Want me to send them?`;
}

/** Said before the local time is known (on the server), and between midnight and 5am. */
export const GREETING_FALLBACK = "Hello";

/** A greeting for the sender's local hour (0 to 23): good morning, good afternoon or good evening. */
export function greetingFor(hour: number | null): string {
  if (hour === null || hour < 5) return GREETING_FALLBACK;
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** Every value a template can use, from the lead's real details and the sender's profile, in one tone. */
export function templateValues(input: TemplateInput, tone: TemplateTone = "friendly"): TemplateValues {
  const { lead, issues, sender, reportUrl } = input;
  const clauses = issues.map((issue) => issueClause(issue.description)).filter(Boolean);
  const firstIn = (categories: string[]) => {
    const issue = issues.find((i) => categories.includes(i.category));
    return issue ? issueClause(issue.description) : (clauses[0] ?? null);
  };
  const strong = (lead.rating ?? 0) >= STRONG_RATING && (lead.reviewCount ?? 0) >= STRONG_REVIEW_COUNT;
  const service = sender.service?.trim() || SERVICE_FALLBACK;
  const found = foundOn(lead.source);

  const offerLine = lead.hasWebsite
    ? reportUrl
      ? `I put together a short free review of your website: ${reportUrl}`
      : "I have a few quick ideas to help your website bring in more enquiries."
    : "I could make you a free one page mock up of a website, so you can see what it would look like.";
  // Messages have 300 characters, so their offer says the same in fewer words.
  const messageOffer = lead.hasWebsite
    ? reportUrl
      ? `I made a free review of your website: ${reportUrl}`
      : "I have a few quick ideas for your website."
    : "I could make you a free mock up of a website.";
  const callOffer = lead.hasWebsite
    ? "I put together a short free review of your website, with a few fixes that could bring in more enquiries. Could I email it to you, or walk you through it in 10 minutes?"
    : `I noticed ${lead.name} doesn't have a website yet. I ${service}, and I could make you a free one page mock up so you can see what it would look like. Would that be useful?`;
  const price = sender.startingPrice?.trim();
  const name = sender.name?.trim() || null;

  return {
    greeting: GREETING_FALLBACK,
    intro: senderIntro(sender, tone, lead.city),
    business: lead.name.trim(),
    found_on: found,
    city: lead.city?.trim() || CITY_FALLBACK,
    niche: nicheForTemplate(input.searchedNiche, lead.category) ?? NICHE_FALLBACK,
    issue_1: clauses[0] ?? null,
    issue_2: clauses[1] ?? null,
    mobile_issue: firstIn(["mobile", "speed"]),
    google_issue: firstIn(["seo"]),
    website_health: lead.hasWebsite && typeof input.health === "number" ? `${input.health} out of 100` : null,
    report_link: reportUrl,
    with_reviews: strong ? " with strong reviews" : null,
    offer_line: offerLine,
    message_offer: messageOffer,
    message_pitch: messagePitch(lead, reportUrl, tone, found),
    call_offer: callOffer,
    price_sentence: price ? `Projects like this usually cost ${price}.` : null,
    sender_name: name,
    sender_first_name: name ? firstName(name) : null,
    studio_name: sender.studioName,
    portfolio_link: sender.portfolioUrl,
    service,
    signature: sender.signature,
    sender_address: input.senderAddress,
  };
}

/** Filled values for one tone, and shorter ones to fall back on when a message runs long. */
export type ToneValues = { values: TemplateValues; shorter: TemplateValues[] };

/**
 * Shorter values to fall back on, in order, when a filled message runs over
 * its limit: first the intro drops the city (and, Formal, the surname), then
 * the pitch drops where the business was found, then a form note drops the
 * portfolio link.
 */
export function compactTemplateValues(input: TemplateInput, tone: TemplateTone = "friendly"): TemplateValues[] {
  const intro = senderIntro(input.sender, tone, input.lead.city, { compact: true });
  const unsourced = { intro, found_on: null, message_pitch: messagePitch(input.lead, input.reportUrl, tone, null) };
  return [{ intro }, unsourced, { ...unsourced, portfolio_link: null }];
}
