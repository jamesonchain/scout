import { describe, expect, it, vi } from "vitest";
import { createR2Storage } from "./r2";

const config = {
  accountId: "acct",
  accessKeyId: "AKIA",
  secretAccessKey: "secret",
  bucket: "scout",
  publicUrl: "https://files.example.com/",
};

describe("createR2Storage", () => {
  it("uploads with a signed PUT to the bucket endpoint", async () => {
    const fetchImpl = vi.fn<(req: Request) => Promise<Response>>(async () => new Response(null, { status: 200 }));
    const storage = createR2Storage(config, fetchImpl as unknown as typeof fetch);
    await storage.put("scans/s1/desktop.jpg", new Uint8Array([1, 2, 3]), "image/jpeg");
    const request = fetchImpl.mock.calls[0][0];
    expect(request.method).toBe("PUT");
    expect(request.url).toBe("https://acct.r2.cloudflarestorage.com/scout/scans/s1/desktop.jpg");
    expect(request.headers.get("authorization")).toMatch(/^AWS4-HMAC-SHA256 Credential=AKIA\//);
    expect(request.headers.get("content-type")).toBe("image/jpeg");
  });

  it("throws when the upload fails", async () => {
    const storage = createR2Storage(config, (async () => new Response(null, { status: 403 })) as unknown as typeof fetch);
    await expect(storage.put("a.txt", new Uint8Array(), "text/plain")).rejects.toThrow("403");
  });

  it("returns null for a missing object", async () => {
    const storage = createR2Storage(config, (async () => new Response(null, { status: 404 })) as unknown as typeof fetch);
    expect(await storage.get("missing.txt")).toBeNull();
  });

  it("builds public URLs from the bucket domain", () => {
    expect(createR2Storage(config).publicUrl("scans/s1/mobile.jpg")).toBe("https://files.example.com/scans/s1/mobile.jpg");
  });
});
