import { describe, expect, it } from "vitest";
import { parseAdmin1, parseCities, parseCountries } from "./geonames";

// Lines in GeoNames' own format (tab separated), trimmed to the columns Scout reads.
const row = (cols: (string | number)[]) => cols.join("\t");
const CITIES = [
  row([2643123, "Manchester", "Manchester", "MAN,Mamucium,Manchestar,Mánchester,Манчестер", 53.48095, -2.23743, "P", "PPLA2", "GB", "", "ENG", "", "", "", 568996, "", 38, "Europe/London", "2023-01-01"]),
  row([3448439, "São Paulo", "Sao Paulo", "Sampa,San Paolo", -23.5475, -46.63611, "P", "PPLA", "BR", "", "27", "", "", "", 10021295, "", 769, "America/Sao_Paulo", "2023-01-01"]),
  row([9999999, "Soho", "Soho", "", 51.51, -0.13, "P", "PPLX", "GB", "", "ENG", "", "", "", 20000, "", 0, "Europe/London", "2023-01-01"]),
].join("\n");
const ADMIN1 = "GB.ENG\tEngland\tEngland\t6269131\nBR.27\tSão Paulo\tSao Paulo\t3448433";
const COUNTRIES = "#ISO\tISO3\tISO-Numeric\tfips\tCountry\nGB\tGBR\t826\tUK\tUnited Kingdom\nBR\tBRA\t076\tBR\tBrazil";

describe("parseCities", () => {
  const cities = parseCities(CITIES, parseAdmin1(ADMIN1), parseCountries(COUNTRIES));

  it("reads name, region, country, coordinates and population", () => {
    expect(cities[0]).toMatchObject({
      id: 2643123,
      name: "Manchester",
      region: "England",
      country: "United Kingdom",
      countryCode: "GB",
      latitude: 53.48095,
      longitude: -2.23743,
      population: 568996,
    });
  });

  it("keys the name, the ASCII name and Latin alternate names, skipping codes and other scripts", () => {
    expect(cities[0]!.keys).toEqual([
      { key: "manchester", kind: "name" },
      { key: "mamucium", kind: "alternate" },
      { key: "manchestar", kind: "alternate" },
    ]);
    expect(cities[1]!.keys.map((k) => k.key)).toEqual(["sao paulo", "sampa", "san paolo"]);
  });

  it("skips sections of a city", () => {
    expect(cities.map((c) => c.name)).not.toContain("Soho");
  });
});
