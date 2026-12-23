import "server-only";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { isDisposableEmail, normalizeEmail } from "@/lib/abuse/email";
import { clientIp, rateLimitMessage } from "@/lib/rate-limit";
import { consumeRateLimit } from "@/server/rate-limit";

/** Error code the login form turns into "use a real inbox". */
export const DISPOSABLE_EMAIL_CODE = "DISPOSABLE_EMAIL";

const SIGN_IN_PATHS = new Set(["/sign-in/magic-link", "/sign-in/social"]);

/**
 * Runs before every Better Auth request. Sign in (which is also sign up) is
 * limited per IP address; magic links are also limited per inbox, so nobody
 * can flood someone else's email, and are refused for throwaway inboxes.
 */
export const signInGuard = createAuthMiddleware(async (ctx) => {
  if (!SIGN_IN_PATHS.has(ctx.path)) return;

  const ip = clientIp(ctx.headers ?? new Headers());
  const byIp = await consumeRateLimit("signInIp", ip);
  if (!byIp.allowed) {
    throw APIError.fromStatus("TOO_MANY_REQUESTS", { message: rateLimitMessage(byIp.retryAfterSeconds) });
  }

  if (ctx.path !== "/sign-in/magic-link") return;
  const email = typeof ctx.body?.email === "string" ? ctx.body.email : "";
  if (isDisposableEmail(email)) {
    throw APIError.fromStatus("BAD_REQUEST", {
      message: "Throwaway inboxes cannot sign up. Use your work or personal email.",
      code: DISPOSABLE_EMAIL_CODE,
    });
  }
  const byInbox = await consumeRateLimit("signInEmail", normalizeEmail(email));
  if (!byInbox.allowed) {
    throw APIError.fromStatus("TOO_MANY_REQUESTS", { message: rateLimitMessage(byInbox.retryAfterSeconds) });
  }
});
