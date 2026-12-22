import "server-only";
import { and, count, eq, isNull } from "drizzle-orm";
import { routes } from "@/config/routes";
import { db } from "@/db";
import { members, type MemberRole } from "@/db/schema/members";
import { users } from "@/db/schema/users";
import { workspaces } from "@/db/schema/workspaces";
import { env } from "@/env";
import { sendEmail } from "@/lib/email/send";
import { inviteEmail } from "@/lib/email/templates/invite";
import { newId } from "@/lib/id";
import { canInvite, inviteExpiry, inviteState, seatLimit } from "@/lib/invites";
import { writeAudit } from "@/server/audit/log";

export class InviteError extends Error {
  constructor(
    public code:
      | "forbidden"
      | "no_seats"
      | "already_member"
      | "not_found"
      | "expired"
      | "used"
      | "wrong_email",
    message: string,
  ) {
    super(message);
  }
}

const MANAGER_ROLES: MemberRole[] = ["owner", "admin"];

/**
 * Invites someone to a workspace by email. Pending invites hold a seat.
 * Re-inviting a pending email refreshes its token and expiry.
 */
export async function createInvite(input: {
  workspaceId: string;
  inviter: { id: string; name: string; role: MemberRole };
  email: string;
  role?: Exclude<MemberRole, "owner">;
}) {
  if (!MANAGER_ROLES.includes(input.inviter.role)) {
    throw new InviteError("forbidden", "Only owners and admins can invite teammates.");
  }
  const email = input.email.trim().toLowerCase();

  const [workspace] = await db
    .select({ id: workspaces.id, name: workspaces.name, planId: workspaces.planId })
    .from(workspaces)
    .where(eq(workspaces.id, input.workspaceId))
    .limit(1);
  if (!workspace) throw new InviteError("not_found", "Workspace not found.");

  const [existing] = await db
    .select()
    .from(members)
    .where(and(eq(members.workspaceId, workspace.id), eq(members.email, email)))
    .limit(1);
  if (existing?.status === "active") {
    throw new InviteError("already_member", `${email} is already in this workspace.`);
  }

  if (!existing) {
    const rows = await db
      .select({ status: members.status, n: count() })
      .from(members)
      .where(eq(members.workspaceId, workspace.id))
      .groupBy(members.status);
    const active = rows.find((r) => r.status === "active")?.n ?? 0;
    const pending = rows.find((r) => r.status === "invited")?.n ?? 0;
    if (!canInvite(seatLimit(workspace.planId), active, pending)) {
      throw new InviteError(
        "no_seats",
        "All seats are in use. Upgrade to the Agency plan to add teammates.",
      );
    }
  }

  const token = newId(undefined, 32);
  const values = {
    inviteToken: token,
    invitedById: input.inviter.id,
    invitedAt: new Date(),
    inviteExpiresAt: inviteExpiry(),
    role: input.role ?? "member",
  };

  const [invite] = existing
    ? await db.update(members).set(values).where(eq(members.id, existing.id)).returning()
    : await db
        .insert(members)
        .values({ workspaceId: workspace.id, email, status: "invited", ...values })
        .returning();
  if (!invite) throw new Error("Invite write returned no row");

  await sendEmail({
    to: email,
    tag: "workspace_invite",
    workspaceId: workspace.id,
    content: inviteEmail({
      inviterName: input.inviter.name,
      workspaceName: workspace.name,
      url: new URL(routes.invite(token), env.NEXT_PUBLIC_APP_URL).toString(),
    }),
  });

  await writeAudit({
    action: "member.invited",
    workspaceId: workspace.id,
    actorId: input.inviter.id,
    targetType: "member",
    targetId: invite.id,
    metadata: { email, role: invite.role },
  });

  return invite;
}

/** Invite details for the accept page. */
export async function getInviteByToken(token: string) {
  const [row] = await db
    .select({
      invite: members,
      workspaceName: workspaces.name,
      inviterName: users.name,
    })
    .from(members)
    .innerJoin(workspaces, eq(members.workspaceId, workspaces.id))
    .leftJoin(users, eq(members.invitedById, users.id))
    .where(eq(members.inviteToken, token))
    .limit(1);
  return row ?? null;
}

/**
 * Accepts an invite for the signed in user. The email must match the invite.
 * The joined workspace becomes the user's current one, and onboarding is
 * skipped because the workspace is already set up.
 */
export async function acceptInvite(token: string, user: { id: string; email: string }) {
  const row = await getInviteByToken(token);
  if (!row) throw new InviteError("not_found", "This invite link is not valid.");

  const state = inviteState(row.invite, user.email);
  if (state === "expired") throw new InviteError("expired", "This invite has expired.");
  if (state === "used") throw new InviteError("used", "This invite was already accepted.");
  if (state === "wrong_email") {
    throw new InviteError(
      "wrong_email",
      `This invite was sent to ${row.invite.email}. Sign in with that email to accept it.`,
    );
  }

  await db.transaction(async (tx) => {
    // Guard against a duplicate membership if the user already joined another way.
    const [already] = await tx
      .select({ id: members.id })
      .from(members)
      .where(and(eq(members.workspaceId, row.invite.workspaceId), eq(members.userId, user.id)))
      .limit(1);

    if (already) {
      await tx.delete(members).where(eq(members.id, row.invite.id));
    } else {
      await tx
        .update(members)
        .set({ userId: user.id, status: "active", joinedAt: new Date(), inviteToken: null })
        .where(eq(members.id, row.invite.id));
    }

    await tx
      .update(users)
      .set({ lastWorkspaceId: row.invite.workspaceId })
      .where(eq(users.id, user.id));
    await tx
      .update(users)
      .set({ onboardingCompletedAt: new Date() })
      .where(and(eq(users.id, user.id), isNull(users.onboardingCompletedAt)));

    await writeAudit(
      {
        action: "member.joined",
        workspaceId: row.invite.workspaceId,
        actorId: user.id,
        targetType: "member",
        targetId: row.invite.id,
      },
      tx,
    );
  });

  return { workspaceId: row.invite.workspaceId, workspaceName: row.workspaceName };
}

/** Cancels a pending invite, freeing its seat. */
export async function revokeInvite(input: {
  workspaceId: string;
  memberId: string;
  actor: { id: string; role: MemberRole };
}) {
  if (!MANAGER_ROLES.includes(input.actor.role)) {
    throw new InviteError("forbidden", "Only owners and admins can revoke invites.");
  }
  const deleted = await db
    .delete(members)
    .where(
      and(
        eq(members.id, input.memberId),
        eq(members.workspaceId, input.workspaceId),
        eq(members.status, "invited"),
      ),
    )
    .returning({ id: members.id });
  if (deleted.length === 0) throw new InviteError("not_found", "Invite not found.");

  await writeAudit({
    action: "member.invite_revoked",
    workspaceId: input.workspaceId,
    actorId: input.actor.id,
    targetType: "member",
    targetId: input.memberId,
  });
}
