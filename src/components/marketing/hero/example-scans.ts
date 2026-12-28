import { matchNiche } from "@/config/niches";
import { SAMPLES } from "@/content/samples";
import { websiteHealth } from "@/lib/scores/website-health";

/** Where each sample's city is, so the globe can turn to it. Real coordinates of the city centres. */
const CITY_POINTS: Record<string, { lat: number; lng: number; short: string }> = {
  "Leeds, UK": { lat: 53.8008, lng: -1.5491, short: "Leeds" },
  "Portland, OR": { lat: 45.5152, lng: -122.6784, short: "Portland" },
  "Tulsa, OK": { lat: 36.154, lng: -95.9928, short: "Tulsa" },
};

/**
 * One city of the home page's example scan, made from a real sample report:
 * the search that found the business, the business, its website health
 * (from the stored bars, like every other surface) and its stored
 * Opportunity Score. No number here is made up for the animation.
 */
export type ExampleScan = {
  slug: string;
  /** "Dentists in Leeds, UK". */
  search: string;
  city: string;
  lat: number;
  lng: number;
  name: string;
  category: string | null;
  health: number;
  opportunity: number;
  logo: string | null;
};

function nicheLabel(niche: string): string {
  return matchNiche(niche)?.label ?? niche.charAt(0).toUpperCase() + niche.slice(1);
}

export const EXAMPLE_SCANS: readonly ExampleScan[] = SAMPLES.flatMap((sample) => {
  const point = CITY_POINTS[sample.search.location];
  const health = websiteHealth(sample.categoryScores);
  if (!point || health === null) return [];
  return [
    {
      slug: sample.slug,
      search: `${nicheLabel(sample.search.niche)} in ${sample.search.location}`,
      city: point.short,
      lat: point.lat,
      lng: point.lng,
      name: sample.business.name.split(" - ")[0]!,
      category: sample.business.category,
      health,
      opportunity: sample.opportunityScore,
      logo: sample.images.logo ?? null,
    },
  ];
});
