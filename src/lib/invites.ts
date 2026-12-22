import { getPlan, type PlanId } from "@/config/plans";

export const INVITE_TTL_DAYS = 7;

export type InviteState = "valid" | "expired" | "used" | "wrong_email";

/** Decides whether an invite can be accepted by the given user email. */
export function inviteState(
  invite: { status: "active" | "invited"; email: string; inviteExpiresAt: Date | null },
  userEmail: string,
  now: Date = new Date(),
): InviteState {
  if (invite.status === "active") return "used";
  if (!invite.inviteExpiresAt || invite.inviteExpiresAt.getTime() <= now.getTime()) {
    return "expired";
  }
  if (invite.email.trim().toLowerCase() !== userEmail.trim().toLowerCase()) return "wrong_email";
  return "valid";
}

/** Seats included with the workspace's plan; the free trial has one. */
export function seatLimit(planId: string | null | undefined): number {
  if (!planId) return getPlan("trial").seats;
  try {
    return getPlan(planId as PlanId).seats;
  } catch {
    return 1;
  }
}

/** Pending invites hold a seat, so a workspace can't over-invite. */
export function canInvite(limit: number, activeMembers: number, pendingInvites: number): boolean {
  return activeMembers + pendingInvites < limit;
}

export function inviteExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);
}
