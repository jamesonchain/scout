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
  /** The lead's mockup link, once one is made. */
  mockupUrl?: string | null;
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

/**
 * The pitch for a message, naming where the business was found: "I found
 * Bella Salon on Google Maps and …". Without a website the offer is a quick
 * mockup, a preview, and the website itself is the paid work.
 */
function messagePitch(lead: TemplateLead, reportUrl: string | null, tone: TemplateTone, found: string | null, compact = false): string {
  const foundIt = `I found ${lead.name.trim()}${found ? ` ${found}` : ""}`;
  if (compact && !lead.hasWebsite) {
    return tone === "formal"
      ? `${foundIt} but could not find a website. I can prepare a quick mockup, then build the site if you like it. Would that interest you?`
      : `${foundIt} but couldn't see a website. I can make a quick mockup, then build the site if you like it. Interested?`;
  }
  if (tone === "formal") {
    if (!lead.hasWebsite)
      return `${foundIt} but could not find a website. I can put together a quick mockup so you can see what a site could look like. If you like it, I would build it for you. Would that be of interest?`;
    if (reportUrl) return `${foundIt} and reviewed your website: ${reportUrl} Would it be useful?`;
    return `${foundIt} and have a few suggestions for your website. May I send them over?`;
  }
  if (!lead.hasWebsite)
    return `${foundIt} but couldn't see a website. I can put together a quick mockup so you can see what a site could look like. If you like it, I'd build it for you. Interested?`;
  if (reportUrl) return `${foundIt} and made you a short review of your website: ${reportUrl} Worth a look?`;
  return `${foundIt} and have a few quick ideas for your website. Want me to send them?`;
}

/**
 * What a reply to a lead who wrote back says about the work: the mockup (or
 * the review) costs nothing, so they can see the idea first, and the website
 * is a paid project priced once Scout's user knows what they need. Compact
 * keeps it short enough for a WhatsApp message.
 */
export function replyOffer(hasWebsite: boolean, tone: TemplateTone, options: { compact?: boolean } = {}): string {
  const would = tone === "formal" ? " would" : "'d";
  if (options.compact) {
    return hasWebsite
      ? `The review is free. If you${would} like me to make the fixes, that's a paid project, priced to what you need.`
      : `The mockup is free, so you see the idea first. If you like it, I${would} build the site as a paid project, priced to your needs.`;
  }
  const share = tone === "formal" ? "I will share the price" : "I'll share the price";
  return hasWebsite
    ? `The review is free, so you can see what I found before deciding anything. If you${would} like me to make the fixes, that would be a paid project, and ${share} once I know what you need.`
    : `The mockup is free, so you can see the idea before deciding anything. If you like it, I${would} build the full website as a paid project, and ${share} once I know what you need.`;
}

/** The one question a reply asks, about what the lead needs. Compact fits a WhatsApp message. */
export function replyQuestion(hasWebsite: boolean, tone: TemplateTone, options: { compact?: boolean } = {}): string {
  const formal = tone === "formal";
  if (options.compact) {
    if (hasWebsite) return formal ? "Would you like only the fixes, or a full redesign?" : "Just the fixes, or a fresh design?";
    return formal ? "Would you like a profile, or online bookings too?" : "Mainly a business profile, or online bookings too?";
  }
  if (hasWebsite) return formal ? "Would you prefer the fixes from the review, or a full redesign?" : "Would you want the fixes from the review, or a fresh design?";
  return formal ? "Would you like mainly a profile of the business, or online bookings as well?" : "Would you want mainly a profile of the business, or also online bookings?";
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
      ? `I put together a short review of your website: ${reportUrl}`
      : "I have a few quick ideas to help your website bring in more enquiries."
    : `I can put together a quick one page mockup so you can see what a site could look like. If you like it, I${tone === "formal" ? " would" : "'d"} build it for you.`;
  // Messages have 300 characters, so their offer says the same in fewer words.
  const messageOffer = lead.hasWebsite
    ? reportUrl
      ? `I made a short review of your website: ${reportUrl}`
      : "I have a few quick ideas for your website."
    : `I can make a quick mockup so you can see the idea. If you like it, I${tone === "formal" ? " would" : "'d"} build the site for you.`;
  const formal = tone === "formal";
  const niche = nicheForTemplate(input.searchedNiche, lead.category) ?? NICHE_FALLBACK;
  const city = lead.city?.trim() || CITY_FALLBACK;
  // Why the call: the lead's real top issue when the scan found one, else what Scout knows for sure.
  const callReason = lead.hasWebsite
    ? clauses[0]
      ? `I was looking at your website and noticed ${clauses[0]}. That could be costing you enquiries from people searching for ${niche} in ${city}.`
      : formal
        ? "I have looked over your website and found a few quick fixes that could bring in more enquiries."
        : "I looked over your website and spotted a few quick fixes that could bring in more enquiries."
    : formal
      ? `I could not find a website for ${lead.name.trim()}. Many people look a business up online before they call, so some may be choosing a competitor they can find.`
      : `I couldn't find a website for ${lead.name.trim()}. A lot of people look a business up online before they call, so some may be picking a competitor they can find.`;
  const callOffer = lead.hasWebsite
    ? formal
      ? "I have put together a short review of your website with the fixes I would make. It only takes a few minutes to go through."
      : "I've put together a short review of your website with the fixes I'd make. It only takes a few minutes to go through."
    : `I ${service}, and I can put together a quick mockup so you can see what a site could look like. If you like it, I${formal ? " would" : "'d"} build it for you.`;
  const price = sender.startingPrice?.trim();
  const name = sender.name?.trim() || null;

  return {
    greeting: GREETING_FALLBACK,
    intro: senderIntro(sender, tone, lead.city),
    business: lead.name.trim(),
    found_on: found,
    city,
    niche,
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
    mockup_link: input.mockupUrl ?? null,
    call_reason: callReason,
    call_offer: callOffer,
    reply_offer: replyOffer(lead.hasWebsite, tone),
    reply_question: replyQuestion(lead.hasWebsite, tone),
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
 * portfolio link. A reply says the same about the work in fewer words from
 * the first step.
 */
export function compactTemplateValues(input: TemplateInput, tone: TemplateTone = "friendly"): TemplateValues[] {
  const intro = senderIntro(input.sender, tone, input.lead.city, { compact: true });
  const reply = {
    reply_offer: replyOffer(input.lead.hasWebsite, tone, { compact: true }),
    reply_question: replyQuestion(input.lead.hasWebsite, tone, { compact: true }),
  };
  const unsourced = { intro, ...reply, found_on: null, message_pitch: messagePitch(input.lead, input.reportUrl, tone, null, true) };
  return [{ intro, ...reply }, unsourced, { ...unsourced, portfolio_link: null }];
}
