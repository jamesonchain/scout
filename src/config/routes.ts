/** Central route paths so links and redirects never drift. */
export const routes = {
  home: "/",
  login: "/login",
  onboarding: "/onboarding",
  overview: "/overview",
  search: (id: string) => `/searches/${id}`,
  invite: (token: string) => `/invite/${token}`,
} as const;

/** Path prefixes that need a signed in user. The proxy redirects early; pages re-check. */
export const PROTECTED_PREFIXES = [
  "/overview",
  "/onboarding",
  "/searches",
  "/leads",
  "/pipeline",
  "/reports",
  "/proposals",
  "/settings",
  "/billing",
  "/admin",
] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
