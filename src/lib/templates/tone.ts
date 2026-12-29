import { matchNiche } from "@/config/niches";
import type { TemplateTone } from "@/config/templates";

/** Professional services, where a formal note reads as respect. */
const FORMAL_NICHES = new Set([
  "lawyers",
  "accountants",
  "insurance",
  "real-estate",
  "architects",
  "dentists",
  "clinics",
  "chiropractors",
  "physiotherapists",
  "opticians",
  "pharmacies",
  "vets",
  "funeral",
]);

/** Words for professional services Scout's niche list doesn't name. */
const FORMAL_WORDS = /\b(financ\w*|bank\w*|wealth|mortgage\w*|invest\w*|advis\w*|consult\w*|notar\w*|surgeon\w*|hospital\w*|medic\w*|health\s?care|law firm\w*|chambers)\b/i;

/**
 * The tone a lead's templates open in: Formal for professional services,
 * Friendly for everyone else. What the person searched for decides first,
 * so a "beauty clinic" found in a search for hair salons stays Friendly.
 */
export function defaultTone(searchedNiche: string | null, category: string | null): TemplateTone {
  for (const text of [searchedNiche, category]) {
    if (!text?.trim()) continue;
    if (FORMAL_WORDS.test(text)) return "formal";
    const niche = matchNiche(text);
    if (niche) return FORMAL_NICHES.has(niche.id) ? "formal" : "friendly";
  }
  return "friendly";
}
