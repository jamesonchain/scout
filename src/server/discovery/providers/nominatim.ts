import { z } from "zod";
import type { GeocodedLocation } from "../types";
import { DISCOVERY_USER_AGENT, type FetchLike, ProviderError } from "./http";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

const placeSchema = z.object({
  lat: z.coerce.number(),
  lon: z.coerce.number(),
  display_name: z.string(),
  name: z.string().optional(),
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

/** Parses a Nominatim `jsonv2` search response; null when nothing matched. */
export function parseNominatim(data: unknown): GeocodedLocation | null {
  const list = z.array(z.unknown()).safeParse(data);
  if (!list.success || list.data.length === 0) return null;
  const place = placeSchema.safeParse(list.data[0]);
  if (!place.success) return null;

  const { lat, lon, display_name, name, address } = place.data;
  return {
    lat,
    lng: lon,
    label: display_name,
    city: address.city ?? address.town ?? address.village ?? address.hamlet ?? address.suburb ?? name ?? null,
    region: address.state ?? address.region ?? address.county ?? null,
    country: address.country ?? null,
    countryCode: address.country_code?.toUpperCase() ?? null,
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
