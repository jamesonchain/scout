/**
 * Parses ADMIN_EMAILS ("a@x.com, b@y.com") into a set of lowercase
 * addresses. Blank entries are ignored, so an empty value admits nobody.
 */
export function parseAdminEmails(raw: string | undefined | null): Set<string> {
  return new Set(
    (raw ?? "")
      .split(/[,\s]+/)
      .map((email) => email.trim().toLowerCase())
      .filter((email) => email.includes("@")),
  );
}

/** True only for a verified address on the allowlist. */
export function isAdmin(
  user: { email: string; emailVerified: boolean } | null | undefined,
  raw: string | undefined | null,
): boolean {
  if (!user?.emailVerified) return false;
  return parseAdminEmails(raw).has(user.email.trim().toLowerCase());
}
