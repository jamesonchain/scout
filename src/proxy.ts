import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { isProtectedPath, routes } from "@/config/routes";
import { isUnknownContentPath } from "@/lib/seo/content-paths";

/**
 * Optimistic auth check: if a protected page is requested without a session
 * cookie, redirect to /login straight away. This only reads the cookie; every
 * protected page still validates the session on the server.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // A blog post, sample or audience page that does not exist gets a real 404.
  if (isUnknownContentPath(pathname)) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }
  if (!isProtectedPath(pathname) || getSessionCookie(request)) {
    return NextResponse.next();
  }
  const loginUrl = new URL(routes.login, request.url);
  loginUrl.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Skip API routes, Next internals, the analytics proxy and static files.
  matcher: ["/((?!api|_next/static|_next/image|ingest|favicon.ico|.*\\.[\\w]+$).*)"],
};
