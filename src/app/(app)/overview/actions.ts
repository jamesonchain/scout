"use server";

import { DEFAULT_LAYOUT, type DashboardLayout } from "@/lib/dashboard/layout";
import { dashboardLayoutSchema } from "@/lib/validation/dashboard";
import { requireUser } from "@/server/auth/session";
import { resetDashboardLayout, saveDashboardLayout } from "@/server/overview/layout";

/** Saves the overview widgets. The page already shows the change; this only stores it. */
export async function saveDashboardLayoutAction(layout: unknown): Promise<{ ok: boolean }> {
  const parsed = dashboardLayoutSchema.safeParse(layout);
  if (!parsed.success) return { ok: false };
  const user = await requireUser();
  await saveDashboardLayout(user.id, parsed.data);
  return { ok: true };
}

/** Puts the default widgets back. */
export async function resetDashboardLayoutAction(): Promise<DashboardLayout> {
  const user = await requireUser();
  await resetDashboardLayout(user.id);
  return DEFAULT_LAYOUT;
}
