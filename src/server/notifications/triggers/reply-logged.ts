import "server-only";
import * as Sentry from "@sentry/nextjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { businesses, leads, users } from "@/db/schema";
import { replyLoggedMessage } from "@/lib/notifications/messages";
import { notify } from "../notify";
import { workspaceMemberIds } from "../recipients";

/**
 * Tells the rest of the team that a prospect replied, when someone moves a
 * deal to Replied. The person who moved it already knows. Never throws.
 */
export async function notifyReplyLogged(input: {
  workspaceId: string;
  dealId: string;
  leadId: string;
  actorId: string | null;
}): Promise<void> {
  try {
    const [members, [lead], actor] = await Promise.all([
      workspaceMemberIds(input.workspaceId),
      db
        .select({ name: businesses.name })
        .from(leads)
        .innerJoin(businesses, eq(businesses.id, leads.businessId))
        .where(eq(leads.id, input.leadId))
        .limit(1),
      input.actorId
        ? db.query.users.findFirst({ where: eq(users.id, input.actorId), columns: { name: true } })
        : null,
    ]);
    const userIds = members.filter((id) => id !== input.actorId);
    if (userIds.length === 0 || !lead) return;
    await notify({
      type: "reply_logged",
      workspaceId: input.workspaceId,
      userIds,
      ...replyLoggedMessage({ leadId: input.leadId, businessName: lead.name, actorName: actor?.name || null }),
      data: { dealId: input.dealId, leadId: input.leadId },
    });
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "notify", type: "reply_logged" } });
  }
}
