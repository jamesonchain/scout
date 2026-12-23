import type { BBox, LatLng } from "@/lib/geo";

/** Where a discovered business came from. Matches `business_source`. */
export type DiscoverySource = "context_dev" | "osm";

/** How big a place is: a town or city, a state or region, or a whole country. */
export type PlaceKind = "place" | "region" | "country";

/** A geocoded search location. */
export type GeocodedLocation = LatLng & {
  /** Human readable label, e.g. "Austin, Travis County, Texas, United States". */
  label: string;
  city: string | null;
  region: string | null;
  country: string | null;
  /** ISO 3166-1 alpha-2, upper case, e.g. "US". */
  countryCode: string | null;
  /** The place's own outline as a box, when the geocoder gave one. */
  bbox: BBox | null;
  kind: PlaceKind;
};

/** A business normalized from any source, always with a website. */
export type DiscoveredBusiness = {
  name: string;
  /** Registrable domain, the dedupe key, e.g. "smithplumbing.com". */
  domain: string;
  website: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  postalCode: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  category: string | null;
  rating: number | null;
  reviewCount: number | null;
  source: DiscoverySource;
  /** The source's own id, e.g. a Google place id or "node/123". */
  sourceId: string;
  /** How the business was found, used to rank duplicates. */
  via: "maps" | "search" | "osm";
  raw: Record<string, unknown>;
};

/** What a discovery run is asked to find. */
export type DiscoveryQuery = {
  niche: string;
  location: string;
  radiusKm: number;
};
