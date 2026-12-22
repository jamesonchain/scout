import "server-only";
import { db } from "@/db";
import { searches } from "@/db/schema/searches";

export type CreateSearchInput = {
  workspaceId: string;
  userId: string;
  niche: string;
  location: string;
  radiusKm: number;
};

/** Records a discovery search in the queued state. */
export async function createSearch(input: CreateSearchInput) {
  const [search] = await db
    .insert(searches)
    .values({
      workspaceId: input.workspaceId,
      createdById: input.userId,
      niche: input.niche,
      location: input.location,
      radiusKm: input.radiusKm,
      status: "queued",
      progressMessage: "Waiting to start",
    })
    .returning();
  if (!search) throw new Error("Search insert returned no row");
  return search;
}
