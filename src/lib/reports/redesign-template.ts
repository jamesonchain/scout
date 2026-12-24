import { clipText } from "@/lib/clip-text";
import { matchNiche } from "@/config/niches";
import { REDESIGN_LIMITS, type RedesignCopy } from "./redesign-copy";

export type RedesignTemplateInput = { businessName: string; category: string | null; city: string | null };

/**
 * Redesign preview copy written without AI, from the business's real name,
 * trade and city: a plain hero and three services any local business
 * offers. Used while AI writing is off. Makes no claims about the business
 * beyond what its listing says.
 */
export function templateRedesignCopy({ businessName, category, city }: RedesignTemplateInput): RedesignCopy {
  const trade = (matchNiche(category ?? "")?.label ?? category ?? "").trim();
  const where = city ? ` in ${city}` : "";
  const headline = trade ? `${trade}${where}` : `${businessName}${where}`;
  const clip = (text: string, max: number) => clipText(text, max);
  return {
    headline: clip(headline, REDESIGN_LIMITS.headline),
    subheadline: clip(
      `${businessName} welcomes new customers${where}. See what we offer, then call or book in a few taps.`,
      REDESIGN_LIMITS.subheadline,
    ),
    ctaLabel: "Get in touch",
    services: [
      { title: "What we offer", description: clip(`Everything ${businessName} does, explained clearly with prices and photos.`, REDESIGN_LIMITS.serviceDescription) },
      { title: "Call or book online", description: "One tap to call, message or book from any phone, any time of day." },
      { title: city ? `Find us in ${city}` : "Find us", description: "Opening hours, directions and how to reach us, all in one place." },
    ].map((s) => ({ title: clip(s.title, REDESIGN_LIMITS.serviceTitle), description: s.description })),
    trustLine: "",
  };
}
