/** Turnstile action name for sign in and sign up; the server rejects tokens minted for anything else. */
export const TURNSTILE_ACTION = "login";

/** Auth endpoints that need a Turnstile token: every way a new account can start. */
export const TURNSTILE_ENDPOINTS = ["/sign-in/magic-link", "/sign-in/social"];

/**
 * Cloudflare's published test secrets (always pass, always fail, token
 * already spent). Their verdicts carry a placeholder hostname and action,
 * so those checks are skipped for them.
 */
export function isTurnstileTestSecret(secret: string): boolean {
  return /^[123]x0{30,}AA$/.test(secret);
}

/** Options for Better Auth's captcha plugin, or null when Turnstile is not configured. */
export function turnstileOptions(secret: string | undefined, appUrl: string) {
  if (!secret) return null;
  const test = isTurnstileTestSecret(secret);
  return {
    provider: "cloudflare-turnstile" as const,
    secretKey: secret,
    endpoints: TURNSTILE_ENDPOINTS,
    expectedAction: test ? undefined : TURNSTILE_ACTION,
    allowedHostnames: test ? undefined : [new URL(appUrl).hostname],
  };
}
