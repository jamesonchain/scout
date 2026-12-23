import { describe, expect, it } from "vitest";
import { findBlock, parseDoNotContact } from "./do-not-contact";

describe("parseDoNotContact", () => {
  it("reads emails, domains and phone numbers", () => {
    expect(parseDoNotContact(" Jane@Acme.com ")).toEqual({ kind: "email", value: "jane@acme.com" });
    expect(parseDoNotContact("mailto:jo@acme.com")).toEqual({ kind: "email", value: "jo@acme.com" });
    expect(parseDoNotContact("https://www.Acme.com/contact")).toEqual({ kind: "domain", value: "acme.com" });
    expect(parseDoNotContact("acme.co.uk")).toEqual({ kind: "domain", value: "acme.co.uk" });
    expect(parseDoNotContact("+44 (0)113 519-9605")).toEqual({ kind: "phone", value: "4401135199605" });
  });

  it("rejects anything else", () => {
    for (const value of ["", "not a thing", "jo@", "12345", "localhost"]) expect(parseDoNotContact(value)).toBeNull();
  });
});

describe("findBlock", () => {
  const lead = { emails: ["hello@acme.com"], phones: ["0113 519 9605"], domain: "www.acme.com" };

  it("matches an email, a domain, a subdomain or a phone written another way", () => {
    expect(findBlock([{ kind: "email", value: "hello@acme.com" }], lead)?.kind).toBe("email");
    expect(findBlock([{ kind: "domain", value: "acme.com" }], lead)?.kind).toBe("domain");
    expect(findBlock([{ kind: "domain", value: "acme.com" }], { ...lead, domain: "shop.acme.com", emails: [] })?.kind).toBe("domain");
    expect(findBlock([{ kind: "phone", value: "441135199605" }], lead)?.kind).toBe("phone");
  });

  it("lets everyone else through", () => {
    expect(findBlock([{ kind: "domain", value: "notacme.com" }, { kind: "email", value: "x@acme.com" }], lead)).toBeNull();
    expect(findBlock([], lead)).toBeNull();
  });
});
