import { describe, expect, it, vi } from "vitest";
import { checkSecurity } from "./security";

function landing(url: string, status = 200) {
  const response = new Response("ok", { status });
  Object.defineProperty(response, "url", { value: url });
  return response;
}

describe("checkSecurity", () => {
  it("passes a site that redirects http to https", async () => {
    const fetchImpl = vi.fn(async (url: string) =>
      landing(url.startsWith("https") ? "https://www.acme.com/" : "https://www.acme.com/"),
    );
    expect(await checkSecurity("acme.com", fetchImpl)).toEqual({
      https: true,
      redirectsToHttps: true,
      finalUrl: "https://www.acme.com/",
      error: null,
    });
  });

  it("flags a site whose http address stays insecure", async () => {
    const fetchImpl = vi.fn(async (url: string) => landing(url));
    const result = await checkSecurity("acme.com", fetchImpl);
    expect(result.https).toBe(true);
    expect(result.redirectsToHttps).toBe(false);
  });

  it("fails https when the certificate is rejected", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.startsWith("https")) {
        throw Object.assign(new TypeError("fetch failed"), { cause: { code: "CERT_HAS_EXPIRED" } });
      }
      return landing("http://acme.com/");
    });
    expect(await checkSecurity("acme.com", fetchImpl)).toEqual({
      https: false,
      redirectsToHttps: false,
      finalUrl: "http://acme.com/",
      error: "CERT_HAS_EXPIRED",
    });
  });

  it("fails https when the secure site sends visitors back to http", async () => {
    const fetchImpl = vi.fn(async () => landing("http://acme.com/"));
    expect((await checkSecurity("acme.com", fetchImpl)).https).toBe(false);
  });

  it("leaves the redirect unknown when http cannot be reached", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.startsWith("http:")) throw new TypeError("fetch failed");
      return landing("https://acme.com/");
    });
    expect((await checkSecurity("acme.com", fetchImpl)).redirectsToHttps).toBeNull();
  });
});
