"use server";

import { redirect } from "next/navigation";
import { routes } from "@/config/routes";
import { requireUser } from "@/server/auth/session";
import { InviteError, acceptInvite } from "@/server/workspaces/invites";

export async function acceptInviteAction(token: string): Promise<{ error: string }> {
  const user = await requireUser();
  try {
    await acceptInvite(token, user);
  } catch (error) {
    if (error instanceof InviteError) return { error: error.message };
    throw error;
  }
  redirect(routes.overview);
}
