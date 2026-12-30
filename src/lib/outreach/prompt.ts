import { REPORT_LINK_TOKEN, SENDER_NAME_TOKEN, SUBJECT_COUNT } from "@/config/outreach";
import { SERVICES, type ServiceId } from "@/config/onboarding";
import type { PitchIssue } from "./pick-issues";

export type OutreachPromptInput = {
  sender: {
    name: string;
    service: ServiceId | null;
    businessName: string | null;
    /** What the sender charges, as they wrote it, e.g. "$800 to $2,000". */
    priceRange?: string | null;
  };
  business: {
    name: string;
    category: string | null;
    city: string | null;
    rating: number | null;
    reviewCount: number | null;
    /** False for a business with no website of its own: the pitch is a first site, not fixes. */
    hasWebsite?: boolean;
  };
  /** Site health 0 to 100, higher is better. */
  healthScore: number | null;
  issues: PitchIssue[];
};

export const OUTREACH_SYSTEM_PROMPT = `You write cold emails for freelancers who improve small business websites.
Each email goes from one real person to one business, sent by hand from their own inbox.

Write:
- ${SUBJECT_COUNT} subject lines: under 50 characters, specific to this business, sentence case, no clickbait, no ALL CAPS, no emojis, no "Re:" or "Fwd:".
- Three first emails with the same facts in different tones:
  - friendly: warm and neighbourly, 90 to 130 words.
  - direct: blunt and brief, 60 to 90 words.
  - expert: precise, names the technical cause and the business impact, 110 to 150 words.
- Two follow ups for when there is no reply:
  - the first, sent a few days later: 40 to 70 words, adds one new finding not led with before.
  - the second, a week later: 30 to 50 words, politely closes the loop.

Rules for every email:
- Open with a plain greeting such as "Hi there," and get to the point. Never write "I hope this email finds you well" or similar filler.
- Name two or three of the supplied issues in plain English and say what each costs the business (missed calls, lost bookings, lower Google rankings). Do not list every issue.
- Write ${REPORT_LINK_TOKEN} exactly once, on its own line, where the reader is invited to see the audit.
- End with one low-pressure question, then a sign-off line and ${SENDER_NAME_TOKEN} on the last line.
- If a price range is supplied, mention it once in each first email, as written; otherwise never mention prices.
- Never invent facts: no client names, results, prices, years of experience, guarantees or statistics that are not supplied.
- Never claim to have visited the business or to be a customer.
- A mockup or an audit is a quick preview; the website or the fixes are a paid project. Never offer the website, a redesign or the fixes for free.
- Do not add an unsubscribe line; one is added after you.
- Plain text only. No markdown, no bullet symbols, no bold. No exclamation marks. No spam words such as "free money", "act now", "guaranteed", "100%".`;

/** For a business with no website of its own: offer a first site, with no audit to point to. */
export const NO_WEBSITE_SYSTEM_PROMPT = `You write cold emails for freelancers who build websites for small businesses.
Each email goes from one real person to one business, sent by hand from their own inbox.
This business has no website of its own: people who search for it find only a map listing or social profile.

Write:
- ${SUBJECT_COUNT} subject lines: under 50 characters, specific to this business, sentence case, no clickbait, no ALL CAPS, no emojis, no "Re:" or "Fwd:".
- Three first emails with the same facts in different tones:
  - friendly: warm and neighbourly, 80 to 120 words.
  - direct: blunt and brief, 50 to 80 words.
  - expert: precise about what a simple site does for a local business (found on Google, clear hours and contact, easy booking or quotes), 100 to 140 words.
- Two follow ups for when there is no reply:
  - the first, sent a few days later: 40 to 70 words, adds one new reason not led with before.
  - the second, a week later: 30 to 50 words, politely closes the loop.

Rules for every email:
- Open with a plain greeting such as "Hi there," and say early, kindly, that you could not find a website for the business. Never mock or shame them for it.
- Explain in plain English what that costs them, using only the supplied facts: customers who search for their trade in their city find competitors first, people cannot check opening hours or services, there is no easy way to book or ask for a quote.
- There is no audit report and no link: do not write any link or placeholder other than ${SENDER_NAME_TOKEN}.
- If a price range is supplied, mention it once in each first email, as written; otherwise never mention prices.
- End with one low-pressure question, then a sign-off line and ${SENDER_NAME_TOKEN} on the last line.
- Never invent facts: no client names, results, prices, years of experience, guarantees or statistics that are not supplied.
- Never claim to have visited the business or to be a customer.
- A mockup or an audit is a quick preview; the website or the fixes are a paid project. Never offer the website, a redesign or the fixes for free.
- Do not add an unsubscribe line; one is added after you.
- Plain text only. No markdown, no bullet symbols, no bold. No exclamation marks. No spam words such as "free money", "act now", "guaranteed", "100%".`;

/** The system prompt for a lead: a first site for a business with none, else fixes from its audit. */
export function outreachSystemPrompt(input: Pick<OutreachPromptInput, "business">): string {
  return input.business.hasWebsite === false ? NO_WEBSITE_SYSTEM_PROMPT : OUTREACH_SYSTEM_PROMPT;
}

const severityLabel: Record<PitchIssue["severity"], string> = {
  critical: "critical",
  high: "high",
  medium: "medium",
  low: "low",
};

/** The user message for an outreach drafts request. */
export function buildOutreachPrompt(input: OutreachPromptInput): string {
  const service = SERVICES.find((s) => s.id === input.sender.service);
  const { business } = input;

  const facts = [
    `Business: ${business.name}`,
    business.category ? `Category: ${business.category}` : null,
    business.city ? `City: ${business.city}` : null,
    business.rating !== null
      ? `Google rating: ${business.rating.toFixed(1)}${business.reviewCount !== null ? ` from ${business.reviewCount} reviews` : ""}`
      : null,
    input.healthScore !== null ? `Website health score from the audit: ${input.healthScore} out of 100` : null,
  ].filter(Boolean);

  const sender = [
    `Sender name: ${input.sender.name}`,
    input.sender.businessName && input.sender.businessName !== input.sender.name
      ? `Sender's business: ${input.sender.businessName}`
      : null,
    service ? `Sender sells: ${service.label} (${service.description})` : null,
    input.sender.priceRange ? `Sender's price range: ${input.sender.priceRange}` : null,
  ].filter(Boolean);

  if (business.hasWebsite === false) {
    return `${facts.join("\n")}
Website: none found. The business has a public listing but no website of its own.

${sender.join("\n")}

Write the subject lines, the three first emails and the two follow ups.`;
  }

  const issues =
    input.issues.length > 0
      ? input.issues
          .map(
            (issue, i) =>
              `${i + 1}. [${severityLabel[issue.severity]}, ${issue.category}] ${issue.title}\n   What it means: ${issue.description}\n   Fix: ${issue.fix}`,
          )
          .join("\n")
      : "No serious problems were found. Keep the emails short and offer the audit as a quick check-up.";

  return `${facts.join("\n")}

${sender.join("\n")}

Audit findings, most important first:
${issues}

Write the subject lines, the three first emails and the two follow ups.`;
}
