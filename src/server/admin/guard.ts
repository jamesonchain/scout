import "server-only";
import { notFound } from "next/navigation";
import { env } from "@/env";
import { isAdmin } from "@/lib/admin/allowlist";
import { getSession, requireUser, type SessionUser } from "@/server/auth/session";

/**
 * The signed in admin, or a 404 for everyone else so the admin area does not
 * reveal that it exists. Signed out visitors go to /login first.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isAdmin(user, env.ADMIN_EMAILS)) notFound();
  return user;
}

/** For server actions and route handlers: the admin, or null to refuse. */
export async function getAdmin(): Promise<SessionUser | null> {
  const session = await getSession();
  return session && isAdmin(session.user, env.ADMIN_EMAILS) ? session.user : null;
}
