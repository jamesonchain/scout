import type { TemplateValues } from "./fill";
import { matchNiche } from "@/config/niches";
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

/** Every value a template can use, from the lead's real details and the sender's profile. */
export function templateValues(input: TemplateInput): TemplateValues {
  const { lead, issues, sender, reportUrl } = input;
  const clauses = issues.map((issue) => issueClause(issue.description)).filter(Boolean);
  const firstIn = (categories: string[]) => {
    const issue = issues.find((i) => categories.includes(i.category));
    return issue ? issueClause(issue.description) : (clauses[0] ?? null);
  };
  const strong = (lead.rating ?? 0) >= STRONG_RATING && (lead.reviewCount ?? 0) >= STRONG_REVIEW_COUNT;
  const service = sender.service?.trim() || SERVICE_FALLBACK;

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

  return {
    business: lead.name.trim(),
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
    call_offer: callOffer,
    price_sentence: price ? `Projects like this usually cost ${price}.` : null,
    sender_name: sender.name,
    studio_name: sender.studioName,
    portfolio_link: sender.portfolioUrl,
    service,
    signature: sender.signature,
    sender_address: input.senderAddress,
  };
}
