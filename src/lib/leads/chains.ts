import { BRANCH_WORDS, CHAINS, type ChainBrand } from "@/config/chains";

/** "Domino's Pizza – Lekki" → "domino s pizza lekki". */
function words(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const BY_DOMAIN = new Map<string, ChainBrand>();
for (const brand of CHAINS) for (const domain of brand.domains) BY_DOMAIN.set(domain, brand);

/** The brand whose corporate site this domain is, or is a page on ("kfc.com", "locations.kfc.com"). */
function brandOfDomain(domain: string | null): ChainBrand | null {
  if (!domain) return null;
  const host = domain.toLowerCase().replace(/^www\./, "");
  const parts = host.split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    const brand = BY_DOMAIN.get(parts.slice(i).join("."));
    if (brand) return brand;
  }
  return null;
}

/**
 * True when the name is the brand's: it starts with one of the brand's
 * names. A common word ("Total", "Spar", "Shell") only counts when the rest
 * of the name is branch words or a place, never another business's own
 * words: "Total Filling Station Lekki" is the chain, "Total Fitness Gym" is not.
 */
function nameIsBrand(name: string, brand: ChainBrand, city: string | null): boolean {
  const text = words(name);
  const place = city ? new Set(words(city).split(" ")) : new Set<string>();
  return brand.names.some((alias) => {
    if (text !== alias && !text.startsWith(`${alias} `)) return false;
    if (!brand.common) return true;
    const rest = text.slice(alias.length).trim().split(" ").filter(Boolean);
    return rest.every((word) => BRANCH_WORDS.has(word) || place.has(word) || /^\d+$/.test(word));
  });
}

export type ChainInput = {
  name: string;
  domain: string | null;
  city?: string | null;
  /** OpenStreetMap's brand tag, set only for brands with their own Wikidata entry. */
  brand?: string | null;
};

/**
 * The chain or franchise a business belongs to, or null for an independent
 * business. A business counts as a chain when its website is the brand's
 * corporate site, when OpenStreetMap tags it with a known brand, or when its
 * name is a brand on Scout's list, whose corporate website lives elsewhere.
 */
export function chainBrand(business: ChainInput): string | null {
  const byDomain = brandOfDomain(business.domain);
  if (byDomain) return byDomain.brand;
  const city = business.city ?? null;
  const listed = CHAINS.find((brand) => nameIsBrand(business.name, brand, city));
  if (listed) return listed.brand;
  const tagged = business.brand?.trim();
  return tagged ? tagged : null;
}
