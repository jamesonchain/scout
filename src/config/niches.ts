/** An OpenStreetMap tag filter, e.g. ["craft", "plumber"]. */
export type OsmTag = readonly [key: string, value: string];

export type Niche = {
  /** Stable id, e.g. "plumbers". */
  id: string;
  /** What the picker shows, plural, e.g. "Plumbers". */
  label: string;
  /**
   * Lowercase keywords matched against what a user types. Keywords of three
   * letters or fewer match whole words only (singular or plural); longer ones
   * match anywhere, so "plumb" covers "plumbing" and "plumbers".
   */
  keywords: readonly string[];
  /** OpenStreetMap tags for businesses in the niche. */
  osm: readonly OsmTag[];
};

/**
 * Niches Scout knows how to find on OpenStreetMap. The first match wins, so
 * specific phrases sit before general ones ("car dealer" before "car repair",
 * "pet groom" before "groom", "barber" before "hair", "vet" before "clinic"). A picker label always
 * matches its own niche.
 */
export const NICHES: readonly Niche[] = [
  { id: "dentists", label: "Dentists", keywords: ["dentist", "dental", "orthodont", "endodont", "periodont"], osm: [["amenity", "dentist"], ["healthcare", "dentist"]] },
  { id: "plumbers", label: "Plumbers", keywords: ["plumb"], osm: [["craft", "plumber"]] },
  { id: "electricians", label: "Electricians", keywords: ["electric"], osm: [["craft", "electrician"]] },
  { id: "roofers", label: "Roofers", keywords: ["roof"], osm: [["craft", "roofer"]] },
  { id: "hvac", label: "HVAC", keywords: ["hvac", "heating", "air condition", "furnace", "boiler"], osm: [["craft", "hvac"], ["craft", "heating_engineer"]] },
  { id: "contractors", label: "Contractors and builders", keywords: ["contractor", "builder", "construction", "remodel", "renovat", "handyman"], osm: [["craft", "builder"], ["craft", "handyman"], ["office", "construction_company"]] },
  { id: "painters", label: "Painters and decorators", keywords: ["painter", "painting", "decorat"], osm: [["craft", "painter"]] },
  { id: "carpenters", label: "Carpenters", keywords: ["carpent", "joiner"], osm: [["craft", "carpenter"], ["craft", "joiner"]] },
  { id: "landscapers", label: "Landscapers", keywords: ["landscap", "garden", "lawn"], osm: [["craft", "gardener"], ["shop", "garden_centre"]] },
  { id: "cleaning", label: "Cleaning services", keywords: ["clean", "maid", "janitor"], osm: [["craft", "cleaning"], ["shop", "dry_cleaning"], ["shop", "laundry"]] },
  { id: "locksmiths", label: "Locksmiths", keywords: ["locksmith"], osm: [["shop", "locksmith"], ["craft", "locksmith"]] },
  { id: "movers", label: "Movers", keywords: ["mover", "moving", "removal"], osm: [["office", "moving_company"]] },
  { id: "lawyers", label: "Lawyers", keywords: ["law", "attorney", "solicitor", "lawyer", "legal"], osm: [["office", "lawyer"]] },
  { id: "accountants", label: "Accountants", keywords: ["account", "bookkeep", "tax"], osm: [["office", "accountant"], ["office", "tax_advisor"]] },
  { id: "insurance", label: "Insurance agents", keywords: ["insurance"], osm: [["office", "insurance"]] },
  { id: "real-estate", label: "Real estate agents", keywords: ["real estate", "realtor", "estate agent", "property", "letting"], osm: [["office", "estate_agent"]] },
  { id: "architects", label: "Architects", keywords: ["architect"], osm: [["office", "architect"]] },
  { id: "vets", label: "Vets", keywords: ["vet", "veterinar", "animal hospital"], osm: [["amenity", "veterinary"]] },
  { id: "pet-groomers", label: "Pet groomers", keywords: ["pet groom", "dog groom"], osm: [["shop", "pet_grooming"]] },
  { id: "clinics", label: "Clinics and doctors", keywords: ["doctor", "clinic", "medical", "physician", "gp"], osm: [["amenity", "doctors"], ["amenity", "clinic"], ["healthcare", "clinic"]] },
  { id: "chiropractors", label: "Chiropractors", keywords: ["chiropract"], osm: [["healthcare", "chiropractor"]] },
  { id: "physiotherapists", label: "Physiotherapists", keywords: ["physio", "physical therap"], osm: [["healthcare", "physiotherapist"]] },
  { id: "opticians", label: "Opticians", keywords: ["optician", "optometr", "eye"], osm: [["shop", "optician"], ["healthcare", "optometrist"]] },
  { id: "pharmacies", label: "Pharmacies", keywords: ["pharmac", "chemist", "drug store", "drugstore"], osm: [["amenity", "pharmacy"]] },
  { id: "barbers", label: "Barbers", keywords: ["barber"], osm: [["shop", "hairdresser"]] },
  { id: "beauty", label: "Beauty and nail salons", keywords: ["nail", "beauty", "spa", "esthetic", "lash", "brow", "cosmetic"], osm: [["shop", "beauty"], ["leisure", "spa"]] },
  { id: "salons", label: "Hair salons", keywords: ["hair", "salon", "hairdress"], osm: [["shop", "hairdresser"], ["shop", "beauty"]] },
  { id: "massage", label: "Massage", keywords: ["massage"], osm: [["shop", "massage"]] },
  { id: "tattoo", label: "Tattoo studios", keywords: ["tattoo"], osm: [["shop", "tattoo"]] },
  { id: "gyms", label: "Gyms", keywords: ["gym", "fitness", "crossfit"], osm: [["leisure", "fitness_centre"]] },
  { id: "yoga", label: "Yoga and pilates studios", keywords: ["yoga", "pilates"], osm: [["leisure", "fitness_centre"], ["sport", "yoga"]] },
  { id: "restaurants", label: "Restaurants", keywords: ["restaurant", "pizza", "diner", "food", "eatery", "grill"], osm: [["amenity", "restaurant"], ["amenity", "fast_food"]] },
  { id: "cafes", label: "Cafes", keywords: ["cafe", "café", "coffee"], osm: [["amenity", "cafe"]] },
  { id: "bakeries", label: "Bakeries", keywords: ["bakery", "bakeries", "bakers"], osm: [["shop", "bakery"]] },
  { id: "bars", label: "Bars and pubs", keywords: ["bar", "pub"], osm: [["amenity", "bar"], ["amenity", "pub"]] },
  { id: "hotels", label: "Hotels", keywords: ["hotel", "motel", "guest house", "lodge"], osm: [["tourism", "hotel"], ["tourism", "motel"], ["tourism", "guest_house"]] },
  { id: "car-dealers", label: "Car dealers", keywords: ["car dealer"], osm: [["shop", "car"]] },
  { id: "auto-repair", label: "Auto repair", keywords: ["auto", "car repair", "mechanic", "garage", "tyre", "tire"], osm: [["shop", "car_repair"], ["shop", "tyres"]] },
  { id: "florists", label: "Florists", keywords: ["florist", "flower"], osm: [["shop", "florist"]] },
  { id: "photographers", label: "Photographers", keywords: ["photograph"], osm: [["craft", "photographer"], ["shop", "photo"]] },
  { id: "jewelers", label: "Jewelers", keywords: ["jewel"], osm: [["shop", "jewelry"]] },
  { id: "furniture", label: "Furniture stores", keywords: ["furniture"], osm: [["shop", "furniture"]] },
  { id: "clothing", label: "Clothing stores", keywords: ["clothing", "clothes", "boutique", "fashion"], osm: [["shop", "clothes"], ["shop", "boutique"]] },
  { id: "bike-shops", label: "Bike shops", keywords: ["bike", "bicycle"], osm: [["shop", "bicycle"]] },
  { id: "childcare", label: "Childcare", keywords: ["daycare", "day care", "childcare", "nursery", "preschool"], osm: [["amenity", "childcare"], ["amenity", "kindergarten"]] },
  { id: "driving-schools", label: "Driving schools", keywords: ["driving school"], osm: [["amenity", "driving_school"]] },
  { id: "tutors", label: "Tutors and language schools", keywords: ["tutor", "language school", "lesson"], osm: [["amenity", "language_school"], ["office", "tutoring"]] },
  { id: "printers", label: "Print shops", keywords: ["print", "copy shop"], osm: [["shop", "copyshop"], ["craft", "printer"]] },
  { id: "funeral", label: "Funeral homes", keywords: ["funeral"], osm: [["shop", "funeral_directors"]] },
];

const matches = (text: string, keyword: string) =>
  keyword.length <= 3 ? new RegExp(`\\b${keyword}s?\\b`).test(text) : text.includes(keyword);

/** The catalog niche for what a user typed, or null when Scout has no tags for it. */
export function matchNiche(input: string): Niche | null {
  const text = input.trim().toLowerCase();
  const exact = NICHES.find((niche) => niche.label.toLowerCase() === text);
  if (exact) return exact;
  return NICHES.find((niche) => niche.keywords.some((keyword) => matches(text, keyword))) ?? null;
}

/**
 * Tags for a niche, or an empty list when the niche is not mapped (the
 * caller then falls back to a name search).
 */
export function osmTagsForNiche(niche: string): readonly OsmTag[] {
  return matchNiche(niche)?.osm ?? [];
}

/** What the niche field's hint says about how Scout will read what was typed. */
export function nicheHint(input: string): string {
  if (input.trim().length < 2) return "The kind of business you want to pitch. Pick one from the list or type your own.";
  const niche = matchNiche(input);
  if (!niche) return "Not in Scout’s list, so Scout looks for it in business names.";
  if (niche.label.toLowerCase() === input.trim().toLowerCase()) return "Scout searches map listings in this category.";
  return `Matched to ${niche.label}: Scout searches map listings in that category.`;
}
