import { NextResponse } from "next/server";
import { routes } from "@/config/routes";
import { env } from "@/env";
import { auth } from "@/lib/auth";
import { isSameOriginPost } from "@/lib/same-origin";

/**
 * Signs out in one response: the session is deleted (one query), the auth
 * cookies are cleared and the browser goes straight to /login. The menus
 * post a form here, so the page starts changing the moment the person
 * clicks, with no client round trip and no refresh after it.
 */
export async function POST(request: Request) {
  if (!isSameOriginPost(request, env.NEXT_PUBLIC_APP_URL)) return new NextResponse(null, { status: 403 });

  const signedOut = await auth.api.signOut({ headers: request.headers, asResponse: true }).catch(() => null);
  const form = await request.formData().catch(() => null);
  const next = form?.get("next");
  const login = new URL(routes.login, request.url);
  if (typeof next === "string" && next.startsWith("/") && !next.startsWith("//")) login.searchParams.set("next", next);

  const response = NextResponse.redirect(login, 303);
  const fromAuth = signedOut?.headers.getSetCookie() ?? [];
  for (const cookie of fromAuth) response.headers.append("set-cookie", cookie);
  // Clear every Scout auth cookie the browser sent or Better Auth wrote (it leaves an empty
  // dont_remember behind), even if the session was already gone. The last header for a name wins.
  // Written as raw headers: response.cookies would rewrite the header and drop the ones copied above.
  const authCookie = /(?:^|;\s*)((?:__Secure-)?better-auth\.[\w.]+)=/g;
  const names = new Set([
    ...[...(request.headers.get("cookie") ?? "").matchAll(authCookie)].map((m) => m[1]!),
    ...fromAuth.flatMap((c) => [...c.matchAll(authCookie)].slice(0, 1).map((m) => m[1]!)),
  ]);
  for (const name of names) {
    const secure = name.startsWith("__Secure-") ? "; Secure" : "";
    response.headers.append("set-cookie", `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax${secure}`);
  }
  response.headers.set("cache-control", "no-store");
  return response;
}
