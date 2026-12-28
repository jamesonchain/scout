import { describe, expect, it } from "vitest";
import cities from "./__fixtures__/geonames-cities.json";
import type { CityRecord } from "./geonames";
import { parsePlaceQuery, placeKey, splitTrailingHint } from "./normalize";
import { countryFlag, type PlaceCandidate, placeLabel, rankPlaces } from "./rank";

// Real GeoNames rows (cities5000), every city with a name starting with the
// prefixes tested here. Candidates are picked the way the database query
// picks them: any search key starting with the typed name.
const records = cities as CityRecord[];

function candidates(name: string): PlaceCandidate[] {
  return records.flatMap((c) => {
    const matchedKeys = c.keys.filter((k) => k.key.startsWith(name)).map((k) => k.key);
    if (matchedKeys.length === 0) return [];
    return [
      {
        id: c.id,
        name: c.name,
        region: c.region,
        country: c.country,
        countryCode: c.countryCode,
        latitude: c.latitude,
        longitude: c.longitude,
        population: c.population,
        nameKeys: [...new Set([placeKey(c.name), placeKey(c.asciiName)])],
        matchedKeys,
        regionKey: c.region ? placeKey(c.region) : null,
        countryKey: placeKey(c.country),
      },
    ];
  });
}

function suggest(text: string): string[] {
  let query = parsePlaceQuery(text);
  let found = rankPlaces(candidates(query.name), query);
  const split = splitTrailingHint(query);
  if (found.length === 0 && split) found = rankPlaces(candidates((query = split).name), query);
  return found.map(placeLabel);
}

describe("rankPlaces", () => {
  it("man: big cities starting with Man, Manchester in England among them", () => {
    const found = suggest("man");
    expect(found).toHaveLength(8);
    expect(found).toContain("Manchester, England, United Kingdom");
    // Exact name first, then by population.
    expect(found[0]).toBe("Man, Montagnes, Ivory Coast");
    expect(found.slice(1, 3)).toEqual(["Manaus, Amazonas, Brazil", "Manila, National Capital Region, Philippines"]);
  });

  it("manch: Manchester, England first, then Manchester, New Hampshire", () => {
    expect(suggest("manch").slice(0, 2)).toEqual(["Manchester, England, United Kingdom", "Manchester, New Hampshire, United States"]);
  });

  it("lagos: Lagos, Nigeria before Lagos, Portugal, exact names before longer ones", () => {
    const found = suggest("lagos");
    expect(found.slice(0, 2)).toEqual(["Lagos, Nigeria", "Lagos, Faro, Portugal"]);
    expect(found.indexOf("Lagos de Moreno, Jalisco, Mexico")).toBeGreaterThan(1);
  });

  it("sao: São Paulo first, without typing the accent", () => {
    expect(suggest("sao")[0]).toBe("São Paulo, Brazil");
    expect(suggest("SÃO")[0]).toBe("São Paulo, Brazil");
  });

  it("london: London, England first, then the other Londons by size", () => {
    expect(suggest("london").slice(0, 3)).toEqual(["London, England, United Kingdom", "London, Ontario, Canada", "London, Ohio, United States"]);
    expect(suggest("LONDON")[0]).toBe("London, England, United Kingdom");
  });

  it("narrows by what comes after the comma: a country, its code, a common name or a state code", () => {
    expect(suggest("Manchester, NH")).toEqual(["Manchester, New Hampshire, United States"]);
    expect(suggest("Manchester, UK")[0]).toBe("Manchester, England, United Kingdom");
    expect(suggest("Manchester, England")[0]).toBe("Manchester, England, United Kingdom");
    expect(suggest("London, Canada")[0]).toBe("London, Ontario, Canada");
    expect(suggest("manchester uk")[0]).toBe("Manchester, England, United Kingdom");
  });

  it("finds a city by an old or other name", () => {
    expect(suggest("bombay")[0]).toBe("Mumbai, Maharashtra, India");
  });

  it("returns at most 8, and each city once", () => {
    const found = suggest("man");
    expect(new Set(found).size).toBe(found.length);
    expect(found.length).toBeLessThanOrEqual(8);
  });
});

describe("place keys", () => {
  it("ignore case, accents and punctuation", () => {
    expect(placeKey("São Paulo")).toBe("sao paulo");
    expect(placeKey("  Saint-Étienne ")).toBe("saint etienne");
    expect(placeKey("Kraków")).toBe("krakow");
    expect(placeKey("Łódź")).toBe("lodz");
    expect(placeKey("Düsseldorf")).toBe("dusseldorf");
  });

  it("split a typed place into a name and hints", () => {
    expect(parsePlaceQuery("Manchester,  New Hampshire, US")).toEqual({ name: "manchester", hints: ["new hampshire", "us"] });
    expect(splitTrailingHint(parsePlaceQuery("manchester uk"))).toEqual({ name: "manchester", hints: ["uk"] });
    expect(splitTrailingHint(parsePlaceQuery("lagos"))).toBeNull();
  });
});

describe("labels and flags", () => {
  it("reads City, Region, Country and skips a region named like the city", () => {
    expect(placeLabel({ name: "Manchester", region: "England", country: "United Kingdom" })).toBe("Manchester, England, United Kingdom");
    expect(placeLabel({ name: "Lagos", region: "Lagos", country: "Nigeria" })).toBe("Lagos, Nigeria");
  });

  it("turns a country code into its flag", () => {
    expect(countryFlag("GB")).toBe("🇬🇧");
    expect(countryFlag("ng")).toBe("🇳🇬");
    expect(countryFlag("")).toBe("");
  });
});
