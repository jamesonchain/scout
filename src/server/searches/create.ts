import "server-only";
import { db } from "@/db";
import { searches } from "@/db/schema/searches";

export type CreateSearchInput = {
  workspaceId: string;
  userId: string;
  niche: string;
  location: string;
  radiusKm: number;
  /** The city the search runs on, when it was picked or matched from Scout's list. */
  place?: { id: number; latitude: number; longitude: number; countryCode: string } | null;
  /** What was typed, when Scout chose the city itself. */
  locationInput?: string | null;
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
      placeId: input.place?.id ?? null,
      latitude: input.place?.latitude ?? null,
      longitude: input.place?.longitude ?? null,
      countryCode: input.place?.countryCode ?? null,
      locationInput: input.locationInput ?? null,
      status: "queued",
      progressMessage: "Waiting to start",
    })
    .returning();
  if (!search) throw new Error("Search insert returned no row");
  return search;
}
