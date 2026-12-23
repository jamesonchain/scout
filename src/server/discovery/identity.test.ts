import { describe, expect, it } from "vitest";
import {
  type IdentityFields,
  addressKey,
  businessFingerprint,
  groupSameBusinesses,
  nameKey,
  phoneKey,
  sameBusiness,
} from "./identity";

const listing = (overrides: Partial<IdentityFields> & { id?: string }): IdentityFields & { id: string } => ({
  id: "x",
  name: "Smile Studio",
  domain: null,
  phone: null,
  address: null,
  latitude: null,
  longitude: null,
  ...overrides,
});

describe("keys", () => {
  it("normalizes names", () => {
    expect(nameKey("The Smile Studio, LLC")).toBe("smile studio");
    expect(nameKey("Café Ñandú & Co.")).toBe("cafe nandu and");
    expect(nameKey("...")).toBe("");
  });

  it("normalizes addresses", () => {
    expect(addressKey("701 Tillery Street, Suite 12")).toBe("701 tillery st ste 12");
    expect(addressKey("701 tillery st. ste 12")).toBe("701 tillery st ste 12");
    expect(addressKey(null)).toBe("");
  });

  it("compares phones by their last nine digits", () => {
    expect(phoneKey("+44 161 496 0000")).toBe(phoneKey("0161 496 0000"));
    expect(phoneKey("+1 (512) 555-0100")).toBe(phoneKey("512.555.0100"));
    expect(phoneKey("12")).toBe("");
  });
});

describe("sameBusiness", () => {
  it("matches on website alone", () => {
    expect(sameBusiness(listing({ domain: "a.com" }), listing({ name: "Other", domain: "a.com" }))).toBe(true);
  });

  it("never matches two different websites", () => {
    expect(sameBusiness(listing({ domain: "a.com", phone: "5125550100" }), listing({ domain: "b.com", phone: "5125550100" }))).toBe(false);
  });

  it("matches the same name with the same phone, address or spot", () => {
    expect(sameBusiness(listing({ phone: "+1 512 555 0100" }), listing({ phone: "512-555-0100" }))).toBe(true);
    expect(sameBusiness(listing({ address: "1 Main Street" }), listing({ address: "1 main st" }))).toBe(true);
    expect(
      sameBusiness(listing({ latitude: 6.4541, longitude: 3.3947 }), listing({ latitude: 6.4545, longitude: 3.3949 })),
    ).toBe(true);
  });

  it("keeps apart same-name branches in different places", () => {
    expect(sameBusiness(listing({ address: "1 Main St" }), listing({ address: "99 High St" }))).toBe(false);
    expect(
      sameBusiness(listing({ latitude: 6.45, longitude: 3.39 }), listing({ latitude: 6.6, longitude: 3.35 })),
    ).toBe(false);
  });

  it("links a listing without a website to one with", () => {
    expect(sameBusiness(listing({ domain: "smile.com", phone: "5125550100" }), listing({ phone: "512 555 0100" }))).toBe(true);
  });
});

describe("businessFingerprint", () => {
  it("prefers phone, then address, then spot", () => {
    expect(businessFingerprint(listing({ phone: "0161 496 0000", address: "1 Main St" }))).toBe("smile studio|t:614960000");
    expect(businessFingerprint(listing({ address: "1 Main Street" }))).toBe("smile studio|a:1 main st");
    expect(businessFingerprint(listing({ latitude: 6.45412, longitude: 3.39468 }))).toBe("smile studio|g:6.454,3.395");
  });

  it("is null with nothing to pin the business to", () => {
    expect(businessFingerprint(listing({}))).toBeNull();
    expect(businessFingerprint(listing({ name: "!!", phone: "5125550100" }))).toBeNull();
  });
});

describe("groupSameBusinesses", () => {
  it("merges chains of matches into one group", () => {
    const a = listing({ id: "a", domain: "smile.com", phone: "5125550100" });
    const b = listing({ id: "b", phone: "512 555 0100", address: "1 Main St" });
    const c = listing({ id: "c", address: "1 Main Street" });
    const d = listing({ id: "d", name: "Other Dental", address: "1 Main St" });
    const groups = groupSameBusinesses([a, b, c, d]).map((g) => g.map((x) => x.id));
    expect(groups).toEqual([["a", "b", "c"], ["d"]]);
  });

  it("keeps listings without a name apart", () => {
    expect(groupSameBusinesses([listing({ id: "a", name: "" }), listing({ id: "b", name: "" })])).toHaveLength(2);
  });
});
