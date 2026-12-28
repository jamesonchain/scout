"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { routes } from "@/config/routes";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { searchSchema } from "@/lib/validation/search";
import { fieldErrors } from "@/lib/validation/settings";
import { writeAudit } from "@/server/audit/log";
import { createSearch } from "@/server/searches/create";
import { enqueueSearch } from "@/server/searches/enqueue";
import { searchLimitReason } from "@/server/searches/limits";
import { resolveSearchPlace } from "@/server/searches/place";
import { requeueSearchForMore } from "@/server/searches/progress";
import { getSearch } from "@/server/searches/queries";
import { rateLimitError } from "@/server/rate-limit";
import { requireWorkspace } from "@/server/workspaces/current";

async function start(input: {
  niche: string;
  location: string;
  radiusKm: number;
  placeId?: number | null;
}): Promise<string | ActionResult> {
  const { user, workspace } = await requireWorkspace();
  const limited = await searchLimitReason(workspace.id);
  if (limited) return fail(limited);

  const resolved = await resolveSearchPlace(input.location, input.placeId);
  const search = await createSearch({
    workspaceId: workspace.id,
    userId: user.id,
    niche: input.niche,
    radiusKm: input.radiusKm,
    ...resolved,
  });
  await enqueueSearch(search);
  await writeAudit({
    action: "search.started",
    workspaceId: workspace.id,
    actorId: user.id,
    targetType: "search",
    targetId: search.id,
    metadata: { niche: input.niche, location: resolved.location, radiusKm: input.radiusKm, placeId: resolved.place?.id ?? null },
  });
  return search.id;
}

/** Starts a discovery search from the search form, then opens it. */
export async function startSearchAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = searchSchema.safeParse({
    niche: formData.get("niche"),
    location: formData.get("location"),
    radiusKm: formData.get("radiusKm") ?? undefined,
    placeId: formData.get("placeId"),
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

  const started = await start({
    niche: previous.niche,
    location: previous.location,
    radiusKm: previous.radiusKm,
    placeId: previous.placeId,
  });
  if (typeof started !== "string") return started;
  redirect(routes.search(started));
}

/** Searches the next tiles of a finished search and adds what they find to it. Free, like any search. */
export async function loadMoreSearchAction(searchId: string): Promise<ActionResult> {
  const { user, workspace } = await requireWorkspace();
  const limited = await rateLimitError("search", workspace.id);
  if (limited) return fail(limited);

  const next = await requeueSearchForMore(workspace.id, searchId);
  if (!next) return fail("There is nothing more to load for this search.");
  await enqueueSearch(next);
  await writeAudit({
    action: "search.load_more",
    workspaceId: workspace.id,
    actorId: user.id,
    targetType: "search",
    targetId: searchId,
    metadata: { tilesDone: next.tilesDone },
  });
  revalidatePath(routes.search(searchId));
  return { ok: true };
}
