import { describe, expect, it, vi } from "vitest";
import mobile from "../__fixtures__/psi-mobile.json";
import { pageSpeedUrl, runPageSpeed } from "./client";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("pageSpeedUrl", () => {
  it("repeats the category parameter", () => {
    const url = new URL(
      pageSpeedUrl({ url: "https://a.com/", strategy: "mobile", categories: ["performance", "seo"], apiKey: "k" }),
    );
    expect(url.searchParams.getAll("category")).toEqual(["performance", "seo"]);
    expect(url.searchParams.get("strategy")).toBe("mobile");
    expect(url.searchParams.get("key")).toBe("k");
  });

  it("omits the key when there is none", () => {
    expect(pageSpeedUrl({ url: "https://a.com/", strategy: "desktop", categories: [] })).not.toContain("key=");
  });
});

describe("runPageSpeed", () => {
  const input = { url: "https://a.com/", strategy: "mobile" as const, categories: ["performance" as const] };

  it("parses a successful run", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(mobile));
    const result = await runPageSpeed(input, fetchImpl);
    expect(result.scores.performance).toBe(59);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("retries once after a server error", async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(json({ error: { message: "backend" } }, 500)).mockResolvedValue(json(mobile));
    await expect(runPageSpeed(input, fetchImpl)).resolves.toMatchObject({ strategy: "mobile" });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("does not retry when the page cannot be tested", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(json({ error: { message: "Lighthouse returned error: FAILED_DOCUMENT_REQUEST" } }, 400));
    await expect(runPageSpeed(input, fetchImpl)).rejects.toThrow("FAILED_DOCUMENT_REQUEST");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("gives up after two network failures", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("socket hang up"));
    await expect(runPageSpeed(input, fetchImpl)).rejects.toThrow("socket hang up");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
