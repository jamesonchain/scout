import { describe, expect, it } from "vitest";
import mobile from "../__fixtures__/scrape-mobile.json";
import { decodeDataUrl, imageExtension } from "./data-url";

describe("decodeDataUrl", () => {
  it("decodes a recorded screenshot", () => {
    const decoded = decodeDataUrl(mobile.screenshot.data);
    expect(decoded?.contentType).toBe("image/jpeg");
    expect(decoded?.bytes[0]).toBe(0xff);
    expect(decoded?.bytes[1]).toBe(0xd8);
  });

  it("returns null for anything else", () => {
    expect(decodeDataUrl("https://example.com/a.jpg")).toBeNull();
    expect(decodeDataUrl(null)).toBeNull();
    expect(decodeDataUrl("data:image/png;base64,")).toBeNull();
  });
});

describe("imageExtension", () => {
  it("maps image types to extensions", () => {
    expect(imageExtension("image/jpeg")).toBe("jpg");
    expect(imageExtension("image/webp")).toBe("webp");
    expect(imageExtension("text/plain")).toBe("bin");
  });
});
