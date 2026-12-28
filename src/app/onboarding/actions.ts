"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { DEFAULT_RADIUS_KM } from "@/config/search";
import { routes } from "@/config/routes";
import { db } from "@/db";
import { users } from "@/db/schema/users";
import { workspaces } from "@/db/schema/workspaces";
import { type OnboardingInput, onboardingSchema } from "@/lib/validation/onboarding";
import { writeAudit } from "@/server/audit/log";
import { createSearch } from "@/server/searches/create";
import { enqueueSearch } from "@/server/searches/enqueue";
import { searchLimitReason } from "@/server/searches/limits";
import { resolveSearchPlace } from "@/server/searches/place";
import { requireWorkspace } from "@/server/workspaces/current";

export type OnboardingState = {
  error?: string;
  fieldErrors?: Partial<Record<keyof OnboardingInput, string>>;
};

/**
 * Saves the onboarding answers to the workspace, marks the user as onboarded
 * and starts their first search in the background, then opens it.
 */
export async function completeOnboarding(input: OnboardingInput): Promise<OnboardingState> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: OnboardingState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof OnboardingInput;
      fieldErrors[key] ??= issue.message;
    }
    return { fieldErrors };
  }

  const { user, workspace, role } = await requireWorkspace();
  const { serviceType, niche } = parsed.data;
  // Onboarding runs once. Posting it again must not start more free searches.
  if (user.onboardingCompletedAt) redirect(routes.overview);

  // A picked or matched city is saved by its full name, so later searches start from it too.
  const resolved = await resolveSearchPlace(parsed.data.city, parsed.data.placeId);
  const city = resolved.location;

  if (role === "owner" || role === "admin") {
    await db
      .update(workspaces)
      .set({ serviceType, niche, city })
      .where(eq(workspaces.id, workspace.id));
  }

  await db
    .update(users)
    .set({ onboardingCompletedAt: new Date() })
    .where(eq(users.id, user.id));

  // The first search obeys the same limits as every other one.
  if (await searchLimitReason(workspace.id)) redirect(routes.searches);

  const search = await createSearch({
    workspaceId: workspace.id,
    userId: user.id,
    niche,
    radiusKm: DEFAULT_RADIUS_KM,
    ...resolved,
  });
  await enqueueSearch(search);

  await writeAudit({
    action: "onboarding.completed",
    workspaceId: workspace.id,
    actorId: user.id,
    metadata: { serviceType, niche, city, searchId: search.id },
  });

  redirect(routes.search(search.id));
}
