"use server";

import { redirect } from "next/navigation";
import { routes } from "@/config/routes";
import { requireUser } from "@/server/auth/session";
import { switchWorkspace } from "@/server/workspaces/switch";

export async function switchWorkspaceAction(workspaceId: string): Promise<{ error: string }> {
  const user = await requireUser();
  const ok = await switchWorkspace(user.id, workspaceId);
  if (!ok) return { error: "You're not a member of that workspace." };
  redirect(routes.overview);
}
