import { describe, expect, it, vi } from "vitest";
import { fetchRemoteImage, MAX_IMAGE_BYTES } from "./remote-image";

vi.mock("server-only", () => ({}));

const png = new Uint8Array([137, 80, 78, 71]);

function response(status: number, headers: Record<string, string>, body: BodyInit | null = null) {
  return new Response(body, { status, headers });
}

const publicOnly = async (host: string) => !host.endsWith(".internal");

describe("fetchRemoteImage", () => {
  it("returns the bytes and a data url", async () => {
    const fetch = vi.fn().mockResolvedValue(response(200, { "content-type": "image/png" }, png));
    const image = await fetchRemoteImage("https://cdn.example/logo.png", { fetch, isPublicHost: publicOnly });
    expect(image?.contentType).toBe("image/png");
    expect(image?.dataUrl).toBe("data:image/png;base64,iVBORw==");
    expect(fetch.mock.calls[0][1]).toMatchObject({ redirect: "manual" });
  });

  it("follows a redirect to a public host", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(response(302, { location: "/real.png" }))
      .mockResolvedValueOnce(response(200, { "content-type": "image/png; charset=binary" }, png));
    const image = await fetchRemoteImage("https://cdn.example/logo", { fetch, isPublicHost: publicOnly });
    expect(image).not.toBeNull();
    expect(fetch.mock.calls[1][0]).toBe("https://cdn.example/real.png");
  });

  it("refuses private hosts, including after a redirect", async () => {
    const fetch = vi.fn().mockResolvedValue(response(302, { location: "http://db.internal/x.png" }));
    expect(await fetchRemoteImage("https://db.internal/x.png", { fetch, isPublicHost: publicOnly })).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    expect(await fetchRemoteImage("https://cdn.example/x", { fetch, isPublicHost: publicOnly })).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("refuses formats renderers cannot draw", async () => {
    const fetch = vi.fn().mockResolvedValue(response(200, { "content-type": "image/webp" }, png));
    expect(await fetchRemoteImage("https://cdn.example/a.webp", { fetch, isPublicHost: publicOnly })).toBeNull();
  });

  it("refuses oversized and empty images", async () => {
    const big = vi
      .fn()
      .mockResolvedValue(response(200, { "content-type": "image/png", "content-length": String(MAX_IMAGE_BYTES + 1) }, png));
    expect(await fetchRemoteImage("https://cdn.example/a.png", { fetch: big, isPublicHost: publicOnly })).toBeNull();
    const empty = vi.fn().mockResolvedValue(response(200, { "content-type": "image/png" }, new Uint8Array()));
    expect(await fetchRemoteImage("https://cdn.example/a.png", { fetch: empty, isPublicHost: publicOnly })).toBeNull();
  });

  it("refuses non-http urls, errors and redirect loops", async () => {
    const fetch = vi.fn().mockResolvedValue(response(301, { location: "https://cdn.example/loop" }));
    expect(await fetchRemoteImage("ftp://cdn.example/a.png", { fetch, isPublicHost: publicOnly })).toBeNull();
    expect(await fetchRemoteImage("not a url", { fetch, isPublicHost: publicOnly })).toBeNull();
    expect(await fetchRemoteImage("https://cdn.example/loop", { fetch, isPublicHost: publicOnly })).toBeNull();
    const failing = vi.fn().mockRejectedValue(new Error("timeout"));
    expect(await fetchRemoteImage("https://cdn.example/a.png", { fetch: failing, isPublicHost: publicOnly })).toBeNull();
  });
});
