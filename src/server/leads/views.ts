import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { savedViews } from "@/db/schema";
import { type LeadsViewState, parseViewState } from "@/lib/leads/view-state";

/** Most saved views a workspace can keep. */
export const MAX_SAVED_VIEWS = 20;

export type SavedLeadsView = { id: string; name: string; state: LeadsViewState };

export async function listSavedViews(workspaceId: string): Promise<SavedLeadsView[]> {
  const rows = await db
    .select({ id: savedViews.id, name: savedViews.name, state: savedViews.state })
    .from(savedViews)
    .where(eq(savedViews.workspaceId, workspaceId))
    .orderBy(asc(savedViews.name));
  return rows.map((row) => ({ ...row, state: parseViewState(row.state) }));
}

export async function countSavedViews(workspaceId: string): Promise<number> {
  return db.$count(savedViews, eq(savedViews.workspaceId, workspaceId));
}

export async function createSavedView(input: {
  workspaceId: string;
  userId: string;
  name: string;
  state: LeadsViewState;
}): Promise<SavedLeadsView> {
  const [row] = await db
    .insert(savedViews)
    .values({ workspaceId: input.workspaceId, createdById: input.userId, name: input.name, state: input.state })
    .returning({ id: savedViews.id, name: savedViews.name });
  return { ...row, state: input.state };
}

export async function deleteSavedView(workspaceId: string, viewId: string): Promise<boolean> {
  const rows = await db
    .delete(savedViews)
    .where(and(eq(savedViews.workspaceId, workspaceId), eq(savedViews.id, viewId)))
    .returning({ id: savedViews.id });
  return rows.length > 0;
}
