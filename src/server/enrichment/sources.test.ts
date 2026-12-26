import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { directoryContacts, lookupQuery, mapsContacts } from "./sources";

const read = (dir: string, name: string) => JSON.parse(readFileSync(join(__dirname, dir, name), "utf8")) as unknown;
/** Recorded Context.dev answers: a Maps lookup and a web search for one Austin plumber, and a Maps search for plumbers. */
const mapsPlace = read("__fixtures__", "context-dev-maps-place.json");
const directory = read("__fixtures__", "context-dev-directory-search.json");
/** Recorded Maps lookups for businesses Google lists under another name, and one under the same name. */
const kfcLagos = read("__fixtures__", "context-dev-maps-kfc-lagos.json");
const leilaLagos = read("__fixtures__", "context-dev-maps-leila-lagos.json");
const jdsManchester = read("__fixtures__", "context-dev-maps-jds-manchester.json");
const mapsSearch = (read("../discovery/__fixtures__", "context-dev-google-maps.json") as { parsed: { data: unknown } }).parsed.data;

const clarke = {
  name: "Clarke Kent Plumbing",
  address: "1408 W Ben White Blvd, Austin, TX 78704",
  city: "Austin",
  countryCode: "US",
  latitude: 30.228483,
  longitude: -97.7812406,
};

describe("lookupQuery", () => {
  it("names the business and where it is", () => {
    expect(lookupQuery(clarke)).toBe("Clarke Kent Plumbing, 1408 W Ben White Blvd, Austin, TX 78704");
    expect(lookupQuery({ ...clarke, address: null })).toBe("Clarke Kent Plumbing, Austin");
  });
});

describe("mapsContacts", () => {
  it("takes the phone from the business's own Maps listing", () => {
    expect(mapsContacts(mapsPlace, clarke)).toEqual([
      expect.objectContaining({ kind: "phone", value: "(512) 477-2200", confidence: "high", source: "listing", sourceUrl: "Google Maps" }),
    ]);
  });

  it("picks the place with the same name among many", () => {
    const radiant = { ...clarke, name: "Radiant Plumbing, Air Conditioning, & Electrical", latitude: 30.3195, longitude: -97.7109 };
    expect(mapsContacts(mapsSearch, radiant).map((c) => c.value)).toEqual(["(512) 690-4935"]);
  });

  it("ignores a same-named place far from where the business is", () => {
    expect(mapsContacts(mapsPlace, { ...clarke, latitude: 30.5, longitude: -97.5 })).toEqual([]);
  });

  it("knows a business by its initials when Maps uses the full name", () => {
    const kfc = { name: "KFC", address: "307 Adeola Odeku Street", city: "Lagos", countryCode: "NG", latitude: 6.4294423, longitude: 3.4228033 };
    expect(mapsContacts(kfcLagos, kfc).map((c) => [c.kind, c.value])).toEqual([["phone", "+234 809 222 2268"]]);
  });

  it("matches a nearby place that shares a distinctive word of the name", () => {
    const leila = { name: "Leila Restaurant", address: "864B Bishop Aboyade Cole Street", city: "Eti-Osa", countryCode: "NG", latitude: 6.434135, longitude: 3.4316492 };
    expect(mapsContacts(leilaLagos, leila).map((c) => [c.kind, c.value])).toEqual([["phone", "+234 807 446 1720"]]);
  });

  it("finds the phone of a business listed under the same name", () => {
    const jds = { name: "JDS Electrical & Plumbing", address: "Copson St, Withington, Manchester M20 3HE, United Kingdom", city: "Manchester", countryCode: "GB", latitude: 53.4339014, longitude: -2.230345 };
    expect(mapsContacts(jdsManchester, jds).map((c) => [c.kind, c.value])).toEqual([["phone", "+44 161 879 7097"]]);
  });

  it("never matches a related name far away, or a shared common word nearby", () => {
    const kfc = { name: "KFC", address: null, city: "Lagos", countryCode: "NG", latitude: 6.44, longitude: 3.43 };
    expect(mapsContacts(kfcLagos, kfc)).toEqual([]);
    const other = { name: "Lagos Restaurant", address: null, city: "Lagos", countryCode: "NG", latitude: 6.434135, longitude: 3.4316492 };
    expect(mapsContacts(leilaLagos, other)).toEqual([]);
  });

  it("finds nothing for another business or a bad payload", () => {
    expect(mapsContacts(mapsPlace, { ...clarke, name: "Lagos Hair Studio" })).toEqual([]);
    expect(mapsContacts({ nope: true }, clarke)).toEqual([]);
  });
});

describe("directoryContacts", () => {
  const found = directoryContacts(directory, clarke);

  it("reads phones from listings that name the business, but not its fax", () => {
    const phones = found.filter((c) => c.kind === "phone").map((c) => c.value.replace(/\D/g, ""));
    expect(phones).toContain("5124772200");
    expect(phones).not.toContain("5129168856");
  });

  it("keeps the business's email and its Facebook page, at lower confidence", () => {
    expect(found).toContainEqual(expect.objectContaining({ kind: "email", value: "dispatch@clarkekentplumbing.com", confidence: "low" }));
    expect(found).toContainEqual(
      expect.objectContaining({ kind: "social", label: "facebook", value: "https://www.facebook.com/p/Clarke-Kent-Plumbing-100063674103366", confidence: "medium" }),
    );
  });

  it("reads nothing from results about other businesses", () => {
    expect(directoryContacts(directory, { ...clarke, name: "Radiant Plumbing" })).toEqual([]);
  });

  it("leaves out an address that looks like a private person's", () => {
    const data = { results: [{ title: "Clarke Kent Plumbing | Austin", url: "https://example.org/a", description: "Owner: jsmith1982@gmail.com" }] };
    expect(directoryContacts(data, clarke)).toEqual([]);
  });
});
