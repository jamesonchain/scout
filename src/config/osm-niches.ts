/** An OpenStreetMap tag filter, e.g. ["craft", "plumber"]. */
export type OsmTag = readonly [key: string, value: string];

/**
 * OpenStreetMap tags for common niches. Keys are lowercase keywords matched
 * against the niche a user types; the first match wins, so put specific
 * phrases before general ones.
 */
const OSM_NICHE_TAGS: ReadonlyArray<readonly [keywords: readonly string[], tags: readonly OsmTag[]]> = [
  [["dentist", "dental", "orthodont"], [["amenity", "dentist"], ["healthcare", "dentist"]]],
  [["plumb"], [["craft", "plumber"]]],
  [["roof"], [["craft", "roofer"]]],
  [["hvac", "heating", "air condition", "furnace"], [["craft", "hvac"]]],
  [["electric"], [["craft", "electrician"]]],
  [["landscap", "garden", "lawn"], [["craft", "gardener"], ["shop", "garden_centre"]]],
  [["law", "attorney", "solicitor", "lawyer"], [["office", "lawyer"]]],
  [["account", "bookkeep", "tax"], [["office", "accountant"], ["office", "tax_advisor"]]],
  [["chiropract"], [["healthcare", "chiropractor"]]],
  [["physio", "physical therap"], [["healthcare", "physiotherapist"]]],
  [["barber"], [["shop", "hairdresser"]]],
  [["hair", "salon"], [["shop", "hairdresser"]]],
  [["nail", "beauty", "spa", "esthetic"], [["shop", "beauty"]]],
  [["cafe", "coffee"], [["amenity", "cafe"]]],
  [["bakery", "bakeries"], [["shop", "bakery"]]],
  [["bar", "pub"], [["amenity", "bar"], ["amenity", "pub"]]],
  [["restaurant", "pizza", "diner", "food"], [["amenity", "restaurant"]]],
  [["auto", "car repair", "mechanic", "garage"], [["shop", "car_repair"]]],
  [["car dealer"], [["shop", "car"]]],
  [["gym", "fitness", "crossfit"], [["leisure", "fitness_centre"]]],
  [["yoga", "pilates"], [["leisure", "fitness_centre"], ["sport", "yoga"]]],
  [["real estate", "realtor", "estate agent"], [["office", "estate_agent"]]],
  [["vet", "veterinar", "animal hospital"], [["amenity", "veterinary"]]],
  [["clean", "maid", "janitor"], [["craft", "cleaning"], ["shop", "dry_cleaning"]]],
  [["florist", "flower"], [["shop", "florist"]]],
  [["photograph"], [["craft", "photographer"], ["shop", "photo"]]],
  [["paint"], [["craft", "painter"]]],
  [["carpent", "joiner"], [["craft", "carpenter"]]],
  [["locksmith"], [["shop", "locksmith"], ["craft", "locksmith"]]],
  [["hotel", "motel"], [["tourism", "hotel"], ["tourism", "motel"]]],
  [["insurance"], [["office", "insurance"]]],
  [["optician", "optometr", "eye"], [["shop", "optician"], ["healthcare", "optometrist"]]],
  [["pharmac"], [["amenity", "pharmacy"]]],
  [["doctor", "clinic", "medical"], [["amenity", "doctors"], ["amenity", "clinic"]]],
  [["pet groom", "dog groom"], [["shop", "pet_grooming"]]],
  [["tattoo"], [["shop", "tattoo"]]],
  [["jewel"], [["shop", "jewelry"]]],
  [["furniture"], [["shop", "furniture"]]],
  [["bike", "bicycle"], [["shop", "bicycle"]]],
  [["daycare", "childcare", "nursery"], [["amenity", "childcare"], ["amenity", "kindergarten"]]],
  [["driving school"], [["amenity", "driving_school"]]],
  [["architect"], [["office", "architect"]]],
];

/**
 * Tags for a niche, or an empty list when the niche is not mapped (the
 * caller then falls back to a name search).
 */
export function osmTagsForNiche(niche: string): readonly OsmTag[] {
  const text = niche.toLowerCase();
  for (const [keywords, tags] of OSM_NICHE_TAGS) {
    if (keywords.some((k) => (k.length <= 3 ? new RegExp(`\\b${k}s?\\b`).test(text) : text.includes(k)))) {
      return tags;
    }
  }
  return [];
}
