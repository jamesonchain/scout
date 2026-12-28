import "server-only";
import type { DiscoveryDeps } from "@/server/discovery/pipeline";
import { parseNominatim } from "@/server/discovery/providers/nominatim";
import type { ContextDevClient } from "@/server/providers/context-dev";
import { parsePageSpeed } from "@/server/scan/pagespeed/parse";
import type { ScanDeps } from "@/server/scan/pipeline";

/**
 * Recorded responses that stand in for paid and public services on the
 * offline e2e server (see isOfflineE2e). They are the same fixtures the unit
 * tests use, loaded on demand so they never weigh on production bundles.
 * Discovery finds the recorded Austin plumbers, or the recorded Manchester
 * dentists when the search runs on Manchester; every scan reads the
 * recorded roofing site.
 */
async function load() {
  const [maps, search, nominatim, overpass, overpassManchester, scrapeDesktop, scrapeMobile, brand, psiDesktop, psiMobile] =
    await Promise.all([
      import("@/server/discovery/__fixtures__/context-dev-google-maps.json"),
      import("@/server/discovery/__fixtures__/context-dev-search.json"),
      import("@/server/discovery/__fixtures__/nominatim-search.json"),
      import("@/server/discovery/__fixtures__/overpass.json"),
      import("@/server/discovery/__fixtures__/overpass-manchester-dentists.json"),
      import("@/server/scan/__fixtures__/scrape-desktop.json"),
      import("@/server/scan/__fixtures__/scrape-mobile.json"),
      import("@/server/scan/__fixtures__/brand.json"),
      import("@/server/scan/__fixtures__/psi-desktop.json"),
      import("@/server/scan/__fixtures__/psi-mobile.json"),
    ]);
  return {
    maps: maps.default,
    search: search.default,
    nominatim: nominatim.default,
    overpass: overpass.default,
    overpassManchester: overpassManchester.default,
    scrapeDesktop: scrapeDesktop.default,
    scrapeMobile: scrapeMobile.default,
    brand: brand.default,
    psiDesktop: psiDesktop.default,
    psiMobile: psiMobile.default,
  };
}

type Fixtures = Awaited<ReturnType<typeof load>>;

/** Whether an Overpass query's first box is around Manchester, UK, rather than Austin. */
function isManchesterQuery(query: string): boolean {
  const match = /\((-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),/.exec(query);
  if (!match) return false;
  const [lat, lng] = [Number(match[1]), Number(match[2])];
  return Math.abs(lat - 53.48) < 1 && Math.abs(lng + 2.24) < 1;
}

/** A Context.dev client that answers from the recordings. */
function contextDev(f: Fixtures): ContextDevClient {
  const scrape = async (params: { formats?: { parse?: boolean; html?: boolean } }) => {
    if (params.formats?.parse) return f.maps;
    return params.formats?.html ? f.scrapeDesktop : f.scrapeMobile;
  };
  return {
    search: async () => f.search,
    web: { scrape },
    brand: { lookup: async () => f.brand },
  } as unknown as ContextDevClient;
}

export async function fixtureDiscoveryServices(): Promise<
  Pick<DiscoveryDeps, "geocode" | "overpass" | "mapsListing" | "webSearch" | "places">
> {
  const f = await load();
  return {
    geocode: async () => parseNominatim(f.nominatim),
    overpass: async (query) => (isManchesterQuery(query) ? f.overpassManchester : f.overpass),
    // Every tile gets the same recorded listing; the pipeline keeps each place only in its own tile.
    mapsListing: async () => ({ data: f.maps.parsed.data, units: 1 }),
    webSearch: async () => ({ data: f.search, units: 2 }),
    places: null,
  };
}

export async function fixtureScanServices(): Promise<
  Pick<ScanDeps, "contextDev" | "fetchHtml" | "pageSpeed" | "security" | "links" | "isPublicHost">
> {
  const f = await load();
  return {
    contextDev: contextDev(f),
    // Null makes the scan use the scraped HTML, as it does when a site blocks direct fetches.
    fetchHtml: async () => null,
    pageSpeed: async (_url, strategy) => parsePageSpeed(strategy === "mobile" ? f.psiMobile : f.psiDesktop, strategy),
    security: async () => ({ https: true, redirectsToHttps: true, finalUrl: f.scrapeDesktop.url, error: null }),
    links: async (urls) => ({ checked: Math.min(urls.length, 20), broken: [] }),
    isPublicHost: async () => true,
  };
}
