import { z } from "zod";
import type { GeocodedLocation, PlaceKind } from "../types";
import { DISCOVERY_USER_AGENT, type FetchLike, ProviderError } from "./http";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

const placeSchema = z.object({
  lat: z.coerce.number(),
  lon: z.coerce.number(),
  display_name: z.string(),
  name: z.string().optional(),
  addresstype: z.string().optional(),
  place_rank: z.coerce.number().optional(),
  /** [south, north, west, east] as strings. */
  boundingbox: z.array(z.coerce.number()).length(4).optional(),
  address: z
    .object({
      city: z.string().optional(),
      town: z.string().optional(),
      village: z.string().optional(),
      hamlet: z.string().optional(),
      suburb: z.string().optional(),
      county: z.string().optional(),
      state: z.string().optional(),
      region: z.string().optional(),
      country: z.string().optional(),
      country_code: z.string().optional(),
    })
    .default({}),
});

const REGION_TYPES = new Set(["state", "province", "region", "county", "state_district", "territory"]);

/**
 * Countries rank 4 and states 8 in Nominatim; the address type settles the
 * cases in between (a "county" can be a large region).
 */
function placeKind(addressType: string | undefined, rank: number | undefined): PlaceKind {
  if (addressType === "country" || (rank !== undefined && rank <= 4)) return "country";
  if ((addressType && REGION_TYPES.has(addressType)) || (rank !== undefined && rank <= 10)) return "region";
  return "place";
}

/** Parses a Nominatim `jsonv2` search response; null when nothing matched. */
export function parseNominatim(data: unknown): GeocodedLocation | null {
  const list = z.array(z.unknown()).safeParse(data);
  if (!list.success || list.data.length === 0) return null;
  const place = placeSchema.safeParse(list.data[0]);
  if (!place.success) return null;

  const { lat, lon, display_name, name, address, addresstype, place_rank, boundingbox } = place.data;
  return {
    lat,
    lng: lon,
    label: display_name,
    city: address.city ?? address.town ?? address.village ?? address.hamlet ?? address.suburb ?? name ?? null,
    region: address.state ?? address.region ?? address.county ?? null,
    country: address.country ?? null,
    countryCode: address.country_code?.toUpperCase() ?? null,
    bbox: boundingbox
      ? { south: boundingbox[0]!, north: boundingbox[1]!, west: boundingbox[2]!, east: boundingbox[3]! }
      : null,
    kind: placeKind(addresstype, place_rank),
  };
}

/**
 * Geocodes a free text location ("Austin, TX") with OpenStreetMap Nominatim.
 * Free, but limited to one request per second per the usage policy; Scout
 * makes one call per search.
 */
export async function geocodeLocation(
  location: string,
  fetchImpl: FetchLike = fetch,
): Promise<GeocodedLocation | null> {
  const url = `${NOMINATIM_URL}?${new URLSearchParams({
    q: location,
    format: "jsonv2",
    limit: "1",
    addressdetails: "1",
  })}`;
  const response = await fetchImpl(url, {
    headers: { "User-Agent": DISCOVERY_USER_AGENT, Accept: "application/json", "Accept-Language": "en" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new ProviderError("nominatim", `HTTP ${response.status}`, response.status);
  return parseNominatim(await response.json());
}
