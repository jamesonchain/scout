/**
 * True when a POST comes from Scout's own pages: its Origin is the app's (or
 * the request's own), or, when a browser sends no Origin, it says the
 * request is same origin. Stops another site from posting a form here.
 */
export function isSameOriginPost(request: Request, appUrl: string): boolean {
  const origin = request.headers.get("origin");
  if (origin) return origin === new URL(appUrl).origin || origin === new URL(request.url).origin;
  const site = request.headers.get("sec-fetch-site");
  return site === "same-origin" || site === "none";
}
