/** Turns Better Auth error codes from the ?error= query into plain English. */
export function authErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  switch (code.toUpperCase()) {
    case "EXPIRED_TOKEN":
    case "INVALID_TOKEN":
    case "ATTEMPTS_EXCEEDED":
      return "That sign in link has expired or was already used. Request a new one below.";
    case "ACCESS_DENIED":
      return "Google sign in was cancelled. Try again, or use your email instead.";
    case "ACCOUNT_NOT_LINKED":
      return "This email is already used with a different sign in method. Use your email link instead.";
    default:
      return "We couldn't sign you in. Please try again.";
  }
}
