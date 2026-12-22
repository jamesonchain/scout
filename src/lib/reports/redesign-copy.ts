import { z } from "zod";

/** Copy for the redesign preview's hero and services section. */
export const redesignCopySchema = z.object({
  headline: z.string().trim().min(3).max(70),
  subheadline: z.string().trim().min(10).max(170),
  ctaLabel: z.string().trim().min(2).max(24),
  services: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(40),
        description: z.string().trim().min(10).max(130),
      }),
    )
    .min(3)
    .max(3),
  /** A short trust line taken from the site, e.g. "Family owned since 1998". Empty when none is stated. */
  trustLine: z.string().trim().max(70),
});

export type RedesignCopy = z.infer<typeof redesignCopySchema>;

export type RedesignPromptInput = {
  businessName: string;
  category: string | null;
  city: string | null;
  siteText: string;
};

export const REDESIGN_SYSTEM_PROMPT = `You write homepage copy for small local businesses.
Rules:
- Use only facts found in the supplied website text: the business's real name, real services and real claims.
- Never invent awards, years in business, prices, guarantees, review counts or certifications.
- If the text does not state a trust claim, return an empty string for trustLine.
- Plain, confident English. No hype words like "revolutionary", "world-class" or "unparalleled". No emojis. No exclamation marks.
- Pick the three services the business most clearly offers. Use their own wording for service names where possible.
- The call to action is a short button label such as "Book a free quote" or "Call now".`;

/** The user message for the redesign copy request. */
export function buildRedesignPrompt(input: RedesignPromptInput): string {
  const facts = [
    `Business name: ${input.businessName}`,
    input.category ? `Category: ${input.category}` : null,
    input.city ? `City: ${input.city}` : null,
  ].filter(Boolean);

  const siteText = input.siteText.trim() || "(The website text could not be read. Use only the facts above.)";

  return `${facts.join("\n")}

Write the hero (headline, subheadline, call to action label), three services with one-sentence descriptions, and an optional trust line for a modern redesign of this business's homepage.

Website text:
"""
${siteText}
"""`;
}
