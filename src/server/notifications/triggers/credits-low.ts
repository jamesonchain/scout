import "server-only";
import * as Sentry from "@sentry/nextjs";
import { CREDITS_LOW_THRESHOLD } from "@/config/notifications";
import { creditsLowMessage } from "@/lib/notifications/messages";
import { notify } from "../notify";
import { workspaceMemberIds } from "../recipients";

/**
 * Warns the workspace once a day when spending leaves it at or below the
 * low-credit threshold. Never throws.
 */
export async function notifyIfCreditsLow(input: { workspaceId: string; balance: number; now?: Date }): Promise<void> {
  if (input.balance > CREDITS_LOW_THRESHOLD) return;
  const day = (input.now ?? new Date()).toISOString().slice(0, 10);
  try {
    await notify({
      type: "credits_low",
      workspaceId: input.workspaceId,
      userIds: await workspaceMemberIds(input.workspaceId),
      ...creditsLowMessage({ workspaceId: input.workspaceId, balance: input.balance, day }),
      data: { balance: input.balance },
    });
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "notify", type: "credits_low" } });
  }
}
