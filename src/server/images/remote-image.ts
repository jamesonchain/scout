import "server-only";
import type { FetchLike } from "@/server/discovery/providers/http";
import { isPublicHost } from "@/server/scan/checks/public-host";

const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;
export const MAX_IMAGE_BYTES = 2_000_000;

/** Formats Satori, resvg and React PDF can all draw. */
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/svg+xml", "image/gif"]);

export type RemoteImage = { bytes: Uint8Array; contentType: string; dataUrl: string };

type Deps = { fetch: FetchLike; isPublicHost: (host: string) => Promise<boolean> };

/**
 * Downloads an image (a prospect's logo) to embed in generated images and
 * PDFs. Every hop is checked against private addresses so a crafted logo
 * URL cannot reach internal services. Returns null for anything unusable.
 */
export async function fetchRemoteImage(
  url: string,
  deps: Deps = { fetch, isPublicHost },
): Promise<RemoteImage | null> {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let parsed: URL;
    try {
      parsed = new URL(current);
    } catch {
      return null;
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (!(await deps.isPublicHost(parsed.hostname))) return null;

    const response = await deps
      .fetch(parsed.toString(), { redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS) })
      .catch(() => null);
    if (!response) return null;

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await response.body?.cancel().catch(() => undefined);
      if (!location) return null;
      current = new URL(location, parsed).toString();
      continue;
    }

    const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    const declared = Number(response.headers.get("content-length") ?? 0);
    if (!response.ok || !ALLOWED_TYPES.has(contentType) || declared > MAX_IMAGE_BYTES) {
      await response.body?.cancel().catch(() => undefined);
      return null;
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) return null;
    const dataUrl = `data:${contentType};base64,${Buffer.from(bytes).toString("base64")}`;
    return { bytes, contentType, dataUrl };
  }
  return null;
}
