import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { emailDrafts } from "@/db/schema";

/** Saves the user's edits to one draft's body. False when the draft is not in the workspace. */
export async function updateDraftBody(workspaceId: string, draftId: string, body: string): Promise<boolean> {
  const updated = await db
    .update(emailDrafts)
    .set({ body })
    .where(and(eq(emailDrafts.id, draftId), eq(emailDrafts.workspaceId, workspaceId)))
    .returning({ id: emailDrafts.id });
  return updated.length > 0;
}

/**
 * Uses one subject line for the lead's first emails, and its "Re:" form for
 * the follow ups so they thread under the first email.
 */
export async function chooseSubject(workspaceId: string, leadId: string, subject: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const initial = await tx
      .update(emailDrafts)
      .set({ subject })
      .where(and(eq(emailDrafts.workspaceId, workspaceId), eq(emailDrafts.leadId, leadId), eq(emailDrafts.kind, "initial")))
      .returning({ id: emailDrafts.id });
    if (initial.length === 0) return false;
    await tx
      .update(emailDrafts)
      .set({ subject: `Re: ${subject}` })
      .where(
        and(
          eq(emailDrafts.workspaceId, workspaceId),
          eq(emailDrafts.leadId, leadId),
          inArray(emailDrafts.kind, ["follow_up_1", "follow_up_2"]),
        ),
      );
    return true;
  });
}
