import { z } from "zod";
import { clipText } from "@/lib/clip-text";

/** Longest each field may be and still fit the preview layout. */
export const REDESIGN_LIMITS = {
  headline: 70,
  subheadline: 170,
  ctaLabel: 24,
  serviceTitle: 40,
  serviceDescription: 130,
  trustLine: 70,
} as const;

/** Copy for the redesign preview's hero and services section, as stored. */
export const redesignCopySchema = z.object({
  headline: z.string().trim().min(3).max(REDESIGN_LIMITS.headline),
  subheadline: z.string().trim().min(10).max(REDESIGN_LIMITS.subheadline),
  ctaLabel: z.string().trim().min(2).max(REDESIGN_LIMITS.ctaLabel),
  services: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(REDESIGN_LIMITS.serviceTitle),
        description: z.string().trim().min(10).max(REDESIGN_LIMITS.serviceDescription),
      }),
    )
    .min(3)
    .max(3),
  /** A short trust line taken from the site, e.g. "Family owned since 1998". Empty when none is stated. */
  trustLine: z.string().trim().max(REDESIGN_LIMITS.trustLine),
});

export type RedesignCopy = z.infer<typeof redesignCopySchema>;

const clipped = (max: number) => z.string().transform((value) => clipText(value, max));

/**
 * Parses model output leniently: models treat length limits as hints, so
 * copy that runs long is clipped at a word boundary instead of rejected.
 * Extra services are dropped. The result always satisfies redesignCopySchema.
 */
export const modelRedesignCopySchema = z
  .object({
    headline: clipped(REDESIGN_LIMITS.headline),
    subheadline: clipped(REDESIGN_LIMITS.subheadline),
    ctaLabel: clipped(REDESIGN_LIMITS.ctaLabel),
    services: z
      .array(
        z.object({
          title: clipped(REDESIGN_LIMITS.serviceTitle),
          description: clipped(REDESIGN_LIMITS.serviceDescription),
        }),
      )
      .min(3)
      .transform((services) => services.slice(0, 3)),
    trustLine: clipped(REDESIGN_LIMITS.trustLine).default(""),
  })
  .pipe(redesignCopySchema);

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
- The call to action is a short button label such as "Book a free quote" or "Call now".
- Length limits (characters): headline ${REDESIGN_LIMITS.headline}, subheadline ${REDESIGN_LIMITS.subheadline}, call to action ${REDESIGN_LIMITS.ctaLabel}, service title ${REDESIGN_LIMITS.serviceTitle}, service description ${REDESIGN_LIMITS.serviceDescription}, trust line ${REDESIGN_LIMITS.trustLine}. Stay well under them.`;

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
