import { describe, expect, it } from "vitest";
import {
  brandingSettingsSchema,
  fieldErrors,
  inviteSchema,
  profileSettingsSchema,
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
