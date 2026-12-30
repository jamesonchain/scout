import { describe, expect, it } from "vitest";
import { isSameOriginPost } from "./same-origin";

const post = (headers: Record<string, string>) => new Request("https://tryscout.website/sign-out", { method: "POST", headers });

describe("isSameOriginPost", () => {
  it("accepts Scout's own pages and refuses other sites", () => {
    expect(isSameOriginPost(post({ origin: "https://tryscout.website" }), "https://tryscout.website")).toBe(true);
    expect(isSameOriginPost(post({ origin: "https://evil.example" }), "https://tryscout.website")).toBe(false);
    expect(isSameOriginPost(post({ "sec-fetch-site": "same-origin" }), "https://tryscout.website")).toBe(true);
    expect(isSameOriginPost(post({ "sec-fetch-site": "cross-site" }), "https://tryscout.website")).toBe(false);
    expect(isSameOriginPost(post({}), "https://tryscout.website")).toBe(false);
  });
});
