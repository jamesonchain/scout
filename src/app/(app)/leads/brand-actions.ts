"use server";

import { z } from "zod";
import { loadBrandKit } from "@/server/brand/load";
import { requireWorkspace } from "@/server/workspaces/current";

export type BrandKitActionResult = { ok: true; changed: boolean } | { ok: false };

/** Looks up the lead's brand kit when its page opens; `changed` says whether the page should refresh. */
export async function loadBrandKitAction(leadId: string): Promise<BrandKitActionResult> {
  const id = z.string().min(1).max(64).safeParse(leadId);
  if (!id.success) return { ok: false };
  const { workspace } = await requireWorkspace();
  const result = await loadBrandKit({ workspaceId: workspace.id, leadId: id.data });
  // A failed lookup still lets the page go on, so its report is made without brand colors.
  return { ok: true, changed: result !== "fresh" && result !== "no_website" };
}
