import { describe, expect, it } from "vitest";
import { collectContacts } from "./contacts";

const business = { phone: "(512) 555-0100", email: null, address: "1 Main St, Austin, TX", website: "https://a.com" };

describe("collectContacts", () => {
  it("lists listing details first", () => {
    expect(collectContacts({ business })).toEqual([
      { type: "phone", value: "(512) 555-0100", source: "listing", href: "tel:5125550100" },
      { type: "address", value: "1 Main St, Austin, TX", source: "listing" },
    ]);
  });

  it("drops duplicate phone numbers, ignoring formatting and the country code", () => {
    const contacts = collectContacts({
      business,
      site: { phoneLinks: ["+15125550100", "5125550199"], emailLinks: [], socials: [] },
    });
    expect(contacts.filter((c) => c.type === "phone").map((c) => c.value)).toEqual(["(512) 555-0100", "5125550199"]);
  });

  it("lowercases and deduplicates emails", () => {
    const contacts = collectContacts({
      business: { ...business, email: "Hello@A.com" },
      site: { phoneLinks: [], emailLinks: ["hello@a.com", "jobs@a.com"], socials: [] },
    });
    expect(contacts.filter((c) => c.type === "email")).toEqual([
      { type: "email", value: "hello@a.com", source: "listing", href: "mailto:hello@a.com" },
      { type: "email", value: "jobs@a.com", source: "website", href: "mailto:jobs@a.com" },
    ]);
  });

  it("keeps one profile per network, preferring the website's", () => {
    const contacts = collectContacts({
      business,
      site: { phoneLinks: [], emailLinks: [], socials: [{ type: "instagram", url: "https://instagram.com/a" }] },
      brand: {
        socials: [
          { type: "instagram", url: "https://instagram.com/other" },
          { type: "linkedin", url: "https://linkedin.com/company/a" },
          { type: "x", url: "javascript:alert(1)" },
        ],
      },
    });
    expect(contacts.filter((c) => c.type === "social").map((c) => [c.label, c.source])).toEqual([
      ["instagram", "website"],
      ["linkedin", "brand"],
    ]);
  });

  it("lists enrichment's contacts first, with confidence and where they were found", () => {
    const contacts = collectContacts({
      business: { ...business, phone: "+1 512 555 0100" },
      saved: [
        { kind: "email", value: "mail@a.com", label: null, source: "website", sourceUrl: "https://a.com/contact", confidence: "high", emailKind: "role" },
        { kind: "phone", value: "5125550100", label: null, source: "website", sourceUrl: "https://a.com/", confidence: "high", emailKind: null },
        { kind: "whatsapp", value: "15125550100", label: null, source: "website", sourceUrl: "https://a.com/", confidence: "high", emailKind: null },
        { kind: "person", value: "Jane Doe", label: "Owner", source: "website", sourceUrl: "https://a.com/team", confidence: "medium", emailKind: null },
      ],
    });
    expect(contacts.map((c) => [c.type, c.confidence ?? null])).toEqual([
      ["email", "high"],
      ["phone", "high"],
      ["whatsapp", "high"],
      ["person", "medium"],
      ["address", null],
    ]);
    expect(contacts[0]).toMatchObject({ emailKind: "role", sourceDetail: "https://a.com/contact" });
    expect(contacts[2]?.href).toBe("https://wa.me/15125550100");
  });

  it("leaves out people's profiles from the brand profile, but keeps the ones the business links itself", () => {
    const contacts = collectContacts({
      business,
      site: { phoneLinks: [], emailLinks: [], socials: [{ type: "linkedin", url: "https://linkedin.com/in/owner" }] },
      brand: { socials: [{ type: "facebook", url: "https://facebook.com/a" }, { type: "x", url: "https://x.com/a" }] },
    });
    expect(contacts.filter((c) => c.type === "social").map((c) => c.value)).toEqual([
      "https://linkedin.com/in/owner",
      "https://facebook.com/a",
      "https://x.com/a",
    ]);
    const fromBrand = collectContacts({ business, brand: { socials: [{ type: "linkedin", url: "https://linkedin.com/in/someone" }] } });
    expect(fromBrand.filter((c) => c.type === "social")).toEqual([]);
  });

  it("includes social profiles from the listing", () => {
    const contacts = collectContacts({ business: { ...business, socials: [{ type: "instagram", url: "https://instagram.com/b" }] } });
    expect(contacts.find((c) => c.type === "social")).toMatchObject({ label: "instagram", source: "listing" });
  });
});
