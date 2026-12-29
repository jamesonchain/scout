import { describe, expect, it } from "vitest";
import {
  brandingSettingsSchema,
  fieldErrors,
  inviteSchema,
  outreachSettingsSchema,
  whiteLabelSettingsSchema,
  profileSettingsSchema,
  senderProfileSchema,
  workspaceSettingsSchema,
} from "@/lib/validation/settings";

describe("workspaceSettingsSchema", () => {
  it("trims the name", () => {
    expect(workspaceSettingsSchema.parse({ name: "  Pixel Studio " }).name).toBe("Pixel Studio");
  });

  it("rejects a one character name", () => {
    expect(workspaceSettingsSchema.safeParse({ name: "P" }).success).toBe(false);
  });
});

describe("profileSettingsSchema", () => {
  it("requires a name", () => {
    const result = profileSettingsSchema.safeParse({ name: "   " });
    expect(result.error?.issues[0]?.message).toBe("Enter your name.");
  });
});

describe("inviteSchema", () => {
  it("normalizes the email", () => {
    expect(inviteSchema.parse({ email: " Sam@Studio.COM ", role: "member" }).email).toBe(
      "sam@studio.com",
    );
  });

  it("does not allow inviting an owner", () => {
    expect(inviteSchema.safeParse({ email: "a@b.co", role: "owner" }).success).toBe(false);
  });
});

describe("brandingSettingsSchema", () => {
  it("turns blank fields into null", () => {
    expect(brandingSettingsSchema.parse({ ctaName: "", ctaPhotoUrl: "", bookingUrl: " " })).toEqual({
      ctaName: null,
      ctaPhotoUrl: null,
      bookingUrl: null,
    });
  });

  it("accepts https links", () => {
    const parsed = brandingSettingsSchema.parse({
      ctaName: "Jane",
      ctaPhotoUrl: "https://cdn.example.com/jane.jpg",
      bookingUrl: "https://cal.com/jane",
    });
    expect(parsed.bookingUrl).toBe("https://cal.com/jane");
  });

  it("rejects non-http links with a readable message", () => {
    const result = brandingSettingsSchema.safeParse({
      ctaName: "",
      ctaPhotoUrl: "",
      bookingUrl: "javascript:alert(1)",
    });
    expect(result.success).toBe(false);
    expect(fieldErrors(result.error!)).toEqual({
      bookingUrl: "Booking link must be a full link starting with https://",
    });
  });
});

describe("whiteLabelSettingsSchema", () => {
  it("normalizes the brand color and keeps blanks empty", () => {
    expect(whiteLabelSettingsSchema.parse({ logoUrl: "", brandColor: " #ABC ", whiteLabel: true })).toEqual({
      logoUrl: null,
      brandColor: "#aabbcc",
      whiteLabel: true,
    });
    expect(whiteLabelSettingsSchema.parse({ logoUrl: "", brandColor: "", whiteLabel: false }).brandColor).toBeNull();
  });

  it("explains a color it cannot read", () => {
    const result = whiteLabelSettingsSchema.safeParse({ logoUrl: "", brandColor: "orange", whiteLabel: false });
    expect(result.success).toBe(false);
    expect(fieldErrors(result.error!)).toEqual({ brandColor: "Use a hex color like #1d4ed8." });
  });

  it("needs an https logo link", () => {
    const result = whiteLabelSettingsSchema.safeParse({ logoUrl: "ftp://x", brandColor: "", whiteLabel: false });
    expect(fieldErrors(result.error!)).toEqual({ logoUrl: "Logo link must be a full link starting with https://" });
  });
});

describe("outreachSettingsSchema", () => {
  it("keeps what was typed, tidied, and treats blanks as unset", () => {
    expect(
      outreachSettingsSchema.parse({ priceRange: "  $800  to $2,000 ", senderAddress: "Unit 4, 12 Mill Lane\nLeeds LS1 4AB" }),
    ).toEqual({ priceRange: "$800 to $2,000", senderAddress: "Unit 4, 12 Mill Lane\nLeeds LS1 4AB" });
    expect(outreachSettingsSchema.parse({ priceRange: "", senderAddress: " " })).toEqual({ priceRange: null, senderAddress: null });
  });

  it("limits the length", () => {
    const result = outreachSettingsSchema.safeParse({ priceRange: "x".repeat(61), senderAddress: "" });
    expect(result.error?.issues[0]?.message).toBe("Price range must be at most 60 characters.");
  });
});

describe("senderProfileSchema", () => {
  const blank = { name: "", role: "", studioName: "", city: "", service: "", portfolioUrl: "", startingPrice: "", signature: "" };

  it("tidies what was typed and treats blanks as unset", () => {
    expect(
      senderProfileSchema.parse({
        name: " Erin  Tester ",
        role: " web designer ",
        studioName: "Northlight Studio",
        city: "Portland",
        service: "websites for local businesses",
        portfolioUrl: "https://northlight.example",
        startingPrice: "from $900",
        signature: "Erin Tester\n+1 503 555 0100",
      }),
    ).toEqual({
      name: "Erin Tester",
      role: "web designer",
      studioName: "Northlight Studio",
      city: "Portland",
      service: "websites for local businesses",
      portfolioUrl: "https://northlight.example",
      startingPrice: "from $900",
      signature: "Erin Tester\n+1 503 555 0100",
    });
    expect(senderProfileSchema.parse(blank)).toEqual({
      name: null,
      role: null,
      studioName: null,
      city: null,
      service: null,
      portfolioUrl: null,
      startingPrice: null,
      signature: null,
    });
  });

  it("needs a full portfolio link", () => {
    const result = senderProfileSchema.safeParse({ ...blank, portfolioUrl: "northlight.example" });
    expect(fieldErrors(result.error!)).toEqual({ portfolioUrl: "Portfolio link must be a full link starting with https://" });
  });
});
