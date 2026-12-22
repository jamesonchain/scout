/**
 * Returns `target` only if it is a same-site relative path, otherwise the
 * fallback. Blocks open redirects such as "//evil.com" or "https://evil.com".
 */
export function safeRedirect(target: string | null | undefined, fallback: string): string {
  if (!target || typeof target !== "string") return fallback;
  if (!target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) {
    return fallback;
  }
  try {
    const url = new URL(target, "http://scout.local");
    if (url.origin !== "http://scout.local") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
