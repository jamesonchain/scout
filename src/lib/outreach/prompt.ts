import { REPORT_LINK_TOKEN, SENDER_NAME_TOKEN, SUBJECT_COUNT } from "@/config/outreach";
import { SERVICES, type ServiceId } from "@/config/onboarding";
import type { PitchIssue } from "./pick-issues";

export type OutreachPromptInput = {
  sender: { name: string; service: ServiceId | null; businessName: string | null };
  business: {
    name: string;
    category: string | null;
    city: string | null;
    rating: number | null;
    reviewCount: number | null;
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
- Write ${REPORT_LINK_TOKEN} exactly once, on its own line, where the reader is invited to see the free audit.
- End with one low-pressure question, then a sign-off line and ${SENDER_NAME_TOKEN} on the last line.
- Never invent facts: no client names, results, prices, years of experience, guarantees or statistics that are not supplied.
- Never claim to have visited the business or to be a customer.
- Do not add an unsubscribe line; one is added after you.
- Plain text only. No markdown, no bullet symbols, no bold. No exclamation marks. No spam words such as "free money", "act now", "guaranteed", "100%".`;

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
  ].filter(Boolean);

  const issues =
    input.issues.length > 0
      ? input.issues
          .map(
            (issue, i) =>
              `${i + 1}. [${severityLabel[issue.severity]}, ${issue.category}] ${issue.title}\n   What it means: ${issue.description}\n   Fix: ${issue.fix}`,
          )
          .join("\n")
      : "No serious problems were found. Keep the emails short and offer the audit as a free check-up.";

  return `${facts.join("\n")}

${sender.join("\n")}

Audit findings, most important first:
${issues}

Write the subject lines, the three first emails and the two follow ups.`;
}
