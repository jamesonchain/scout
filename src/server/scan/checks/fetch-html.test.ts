import { describe, expect, it, vi } from "vitest";
import { fetchHtml, MAX_HTML_BYTES } from "./fetch-html";

function page(body: string | Uint8Array, init: { status?: number; type?: string; url?: string } = {}) {
  const response = new Response(body as BodyInit, {
    status: init.status ?? 200,
    headers: { "content-type": init.type ?? "text/html; charset=utf-8" },
  });
  if (init.url) Object.defineProperty(response, "url", { value: init.url });
  return response;
}

describe("fetchHtml", () => {
  it("returns the HTML and where it ended up", async () => {
    const fetchImpl = vi.fn(async () => page("<html><title>Hi</title></html>", { url: "https://www.a.com/" }));
    expect(await fetchHtml("https://a.com/", fetchImpl)).toEqual({
      html: "<html><title>Hi</title></html>",
      finalUrl: "https://www.a.com/",
    });
  });

  it("returns null for errors and non-HTML responses", async () => {
    expect(await fetchHtml("https://a.com/", vi.fn(async () => page("nope", { status: 500 })))).toBeNull();
    expect(await fetchHtml("https://a.com/", vi.fn(async () => page("{}", { type: "application/json" })))).toBeNull();
    expect(await fetchHtml("https://a.com/", vi.fn(async () => page("   ")))).toBeNull();
  });

  it("stops reading after the size limit", async () => {
    const huge = new Uint8Array(MAX_HTML_BYTES + 500_000).fill(97);
    const result = await fetchHtml("https://a.com/", vi.fn(async () => page(huge)));
    expect(result?.html.length).toBe(MAX_HTML_BYTES);
  });
});
