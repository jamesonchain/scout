"use server";

import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { routes } from "@/config/routes";
import { type ActionResult, fail, ok } from "@/lib/action-result";
import { auth } from "@/lib/auth";
import { unlinkErrorMessage } from "@/lib/auth-errors";
import { PROVIDER_LABELS, isSocialProvider } from "@/lib/sign-in/providers";
import { requireUser } from "@/server/auth/session";
import { getConnectedProviders } from "@/server/auth/sign-in-methods";

/**
 * Disconnects a social provider from the signed in user. Better Auth's
 * unlink endpoint does the work, so the last sign in method guard and its
 * fresh session check both apply.
 */
export async function disconnectProviderAction(provider: string): Promise<ActionResult> {
  if (!isSocialProvider(provider)) return fail(unlinkErrorMessage("ACCOUNT_NOT_FOUND"));
  const user = await requireUser();
  const connected = (await getConnectedProviders(user.id)).find((c) => c.provider === provider);
  if (!connected) return fail(unlinkErrorMessage("ACCOUNT_NOT_FOUND"));

  try {
    await auth.api.unlinkAccount({ body: { accountId: connected.accountId }, headers: await headers() });
  } catch (error) {
    if (error instanceof APIError) return fail(unlinkErrorMessage(error.body?.code));
    throw error;
  }
  revalidatePath(routes.settingsProfile);
  return ok(`${PROVIDER_LABELS[provider]} disconnected.`);
}
