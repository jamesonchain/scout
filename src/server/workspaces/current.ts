import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { members, type MemberRole } from "@/db/schema/members";
import { users } from "@/db/schema/users";
import { workspaces, type Workspace } from "@/db/schema/workspaces";
import { requireUser, type SessionUser } from "@/server/auth/session";
import { provisionWorkspaceForUser } from "./provision";

export type WorkspaceMembership = { workspace: Workspace; role: MemberRole };

/** Active workspaces the user belongs to, oldest first. */
export const getUserWorkspaces = cache(async (userId: string): Promise<WorkspaceMembership[]> => {
  return db
    .select({ workspace: workspaces, role: members.role })
    .from(members)
    .innerJoin(workspaces, eq(members.workspaceId, workspaces.id))
    .where(and(eq(members.userId, userId), eq(members.status, "active")))
    .orderBy(asc(members.createdAt));
});

/**
 * The workspace the user is working in: their last used one if they are
 * still a member, otherwise their first. Provisions one if none exists, so a
 * failed sign up hook heals itself on the next visit.
 */
export async function getCurrentWorkspace(
  user: SessionUser,
  loaded?: WorkspaceMembership[],
): Promise<WorkspaceMembership & { memberships: WorkspaceMembership[] }> {
  const memberships = loaded ?? (await getUserWorkspaces(user.id));
  const preferred =
    memberships.find((m) => m.workspace.id === user.lastWorkspaceId) ?? memberships[0];
  if (preferred) return { ...preferred, memberships };

  // The cached membership list is empty for the rest of this request, so
  // hand back the provisioned workspace as the list too.
  const provisioned: WorkspaceMembership = {
    workspace: await provisionWorkspaceForUser(user),
    role: "owner",
  };
  return { ...provisioned, memberships: [provisioned] };
}

export type WorkspaceContext = WorkspaceMembership & {
  user: SessionUser & {
    lastWorkspaceId?: string | null;
    onboardingCompletedAt?: Date | null;
    firstRunTourCompletedAt?: Date | null;
  };
  /** Every active workspace the user belongs to, oldest first. */
  memberships: WorkspaceMembership[];
};

/**
 * Signed in user plus their current workspace; redirects to /login if signed
 * out. Fields that change during a session (last workspace, onboarding) are
 * read fresh from the database because the session cookie cache can be stale.
 * Both reads go out together, so every page waits one round trip, not two.
 */
export const requireWorkspace = cache(async (): Promise<WorkspaceContext> => {
  const sessionUser = await requireUser();
  const [[fresh], memberships] = await Promise.all([
    db
      .select({
        lastWorkspaceId: users.lastWorkspaceId,
        onboardingCompletedAt: users.onboardingCompletedAt,
        firstRunTourCompletedAt: users.firstRunTourCompletedAt,
      })
      .from(users)
      .where(eq(users.id, sessionUser.id))
      .limit(1),
    getUserWorkspaces(sessionUser.id),
  ]);
  const user = { ...sessionUser, ...fresh };
  const membership = await getCurrentWorkspace(user, memberships);
  return { user, ...membership };
});
