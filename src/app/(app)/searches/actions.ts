"use server";

import { redirect } from "next/navigation";
import { routes } from "@/config/routes";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { searchSchema } from "@/lib/validation/search";
import { fieldErrors } from "@/lib/validation/settings";
import { writeAudit } from "@/server/audit/log";
import { createSearch } from "@/server/searches/create";
import { enqueueSearch } from "@/server/searches/enqueue";
import { searchLimitReason } from "@/server/searches/limits";
import { getSearch } from "@/server/searches/queries";
import { requireWorkspace } from "@/server/workspaces/current";

async function start(input: { niche: string; location: string; radiusKm: number }): Promise<string | ActionResult> {
  const { user, workspace } = await requireWorkspace();
  const limited = await searchLimitReason(workspace.id);
  if (limited) return fail(limited);

  const search = await createSearch({ workspaceId: workspace.id, userId: user.id, ...input });
  await enqueueSearch(search);
  await writeAudit({
    action: "search.started",
    workspaceId: workspace.id,
    actorId: user.id,
    targetType: "search",
    targetId: search.id,
    metadata: input,
  });
  return search.id;
}

/** Starts a discovery search from the search form, then opens it. */
export async function startSearchAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = searchSchema.safeParse({
    niche: formData.get("niche"),
    location: formData.get("location"),
    radiusKm: formData.get("radiusKm") ?? undefined,
  });
  if (!parsed.success) return invalid(fieldErrors(parsed.error));

  const started = await start(parsed.data);
  if (typeof started !== "string") return started;
  redirect(routes.search(started));
}

/** Runs a finished or failed search again with the same niche, location and radius. */
export async function rerunSearchAction(searchId: string): Promise<ActionResult> {
  const { workspace } = await requireWorkspace();
  const previous = await getSearch(workspace.id, searchId);
  if (!previous) return fail("That search no longer exists.");

  const started = await start({ niche: previous.niche, location: previous.location, radiusKm: previous.radiusKm });
  if (typeof started !== "string") return started;
  redirect(routes.search(started));
}
