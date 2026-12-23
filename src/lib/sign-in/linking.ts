import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { canRemoveMethod, signInMethods } from "./methods";
import { isSocialProvider } from "./providers";

/** Error code the settings page turns into "keep at least one way in". */
export const LAST_SIGN_IN_METHOD = "LAST_SIGN_IN_METHOD";

/**
 * How Scout links sign in methods to one account (shared with the account
 * linking tests, so they run exactly this policy):
 *
 * - Signing in with a provider whose verified email matches an existing
 *   account adds that provider to the account instead of making a second
 *   one. Better Auth only does this when both the provider and the account
 *   have verified the email (`requireLocalEmailVerified`). Google always
 *   verifies, so it is trusted outright; GitHub is not, and its sign in only
 *   ever offers the primary verified email.
 * - A signed in user who connects a provider from Settings may use a
 *   provider account under a different email: they are proving both.
 * - Removing methods is governed by `lastSignInMethodGuard`, not by Better
 *   Auth's own "last account" rule, which does not know about email links.
 */
export const ACCOUNT_LINKING = {
  enabled: true,
  trustedProviders: ["google"],
  requireLocalEmailVerified: true,
  allowDifferentEmails: true,
  allowUnlinkingAll: true,
} satisfies NonNullable<NonNullable<BetterAuthOptions["account"]>["accountLinking"]>;

/**
 * Refuses to disconnect a provider when that would leave the account with
 * no way to sign in. Runs before Better Auth's unlink endpoint, so it holds
 * for the settings page and for direct API calls alike.
 */
export function lastSignInMethodGuard(options: { emailLink: boolean }): BetterAuthPlugin {
  return {
    id: "last-sign-in-method-guard",
    hooks: {
      before: [
        {
          matcher: (ctx) => ctx.path === "/unlink-account",
          handler: createAuthMiddleware(async (ctx) => {
            const session = await getSessionFromCtx(ctx);
            if (!session) return;
            const accountId = typeof ctx.body?.accountId === "string" ? ctx.body.accountId : null;
            const accounts = await ctx.context.internalAdapter.findAccounts(session.user.id);
            const target = accounts.find((a) => a.id === accountId);
            if (!target || !isSocialProvider(target.providerId)) return;
            const methods = signInMethods(
              accounts.map((a) => a.providerId),
              options,
            );
            if (!canRemoveMethod(methods, target.providerId)) {
              throw APIError.fromStatus("BAD_REQUEST", {
                message: "Keep at least one way to sign in.",
                code: LAST_SIGN_IN_METHOD,
              });
            }
          }),
        },
      ],
    },
  };
}
