import { describe, expect, it } from "vitest";
import { socialFromListing, socialProfile, whatsappNumber } from "./socials";

describe("socialProfile", () => {
  it.each([
    ["https://www.facebook.com/SmileStudioAustin/", { type: "facebook", url: "https://www.facebook.com/SmileStudioAustin" }],
    ["https://m.facebook.com/profile.php?id=1234&ref=x", { type: "facebook", url: "https://www.facebook.com/profile.php?id=1234" }],
    ["instagram.com/smile.studio?utm_source=site", { type: "instagram", url: "https://instagram.com/smile.studio" }],
    ["https://www.linkedin.com/company/smile-studio/about/", { type: "linkedin", url: "https://www.linkedin.com/company/smile-studio/about" }],
    ["https://twitter.com/smilestudio", { type: "x", url: "https://twitter.com/smilestudio" }],
    ["https://www.tiktok.com/@smilestudio", { type: "tiktok", url: "https://www.tiktok.com/@smilestudio" }],
    ["https://www.youtube.com/@smilestudio", { type: "youtube", url: "https://www.youtube.com/@smilestudio" }],
    [
      "https://www.facebook.com/p/Clarke-Kent-Plumbing-100063674103366/",
      { type: "facebook", url: "https://www.facebook.com/p/Clarke-Kent-Plumbing-100063674103366" },
    ],
  ])("reads %s", (link, profile) => {
    expect(socialProfile(link)).toEqual(profile);
  });

  it.each([
    "https://www.facebook.com/sharer/sharer.php?u=https://smile.com",
    "https://twitter.com/intent/tweet?text=hi",
    "https://www.instagram.com/p/C0abc123/",
    "https://www.linkedin.com/shareArticle?url=x",
    "https://www.youtube.com/watch?v=abc",
    "https://www.facebook.com/profile.php",
    "https://www.facebook.com/",
    "https://pinterest.com/smile",
    "not a url at all",
  ])("ignores %s", (link) => {
    expect(socialProfile(link)).toBeNull();
  });
});

describe("socialFromListing", () => {
  it("builds profiles from handles", () => {
    expect(socialFromListing("instagram", "@smile.studio")).toEqual({ type: "instagram", url: "https://www.instagram.com/smile.studio" });
    expect(socialFromListing("facebook", "SmileStudioAustin")).toEqual({ type: "facebook", url: "https://www.facebook.com/SmileStudioAustin" });
  });

  it("accepts full links for the same network only", () => {
    expect(socialFromListing("instagram", "https://instagram.com/smile")?.url).toBe("https://instagram.com/smile");
    expect(socialFromListing("instagram", "https://facebook.com/smile")).toBeNull();
  });

  it("does not guess LinkedIn or YouTube from a bare handle", () => {
    expect(socialFromListing("linkedin", "smile-studio")).toBeNull();
    expect(socialFromListing("youtube", "smile")).toBeNull();
  });
});

describe("whatsappNumber", () => {
  it("reads both link styles", () => {
    expect(whatsappNumber("https://wa.me/2348012345678?text=Hi")).toBe("2348012345678");
    expect(whatsappNumber("https://api.whatsapp.com/send?phone=+44 7700 900123")).toBe("447700900123");
  });

  it("ignores other links and short numbers", () => {
    expect(whatsappNumber("https://wa.me/")).toBeNull();
    expect(whatsappNumber("https://example.com/?phone=2348012345678")).toBeNull();
    expect(whatsappNumber("nope")).toBeNull();
  });
});
