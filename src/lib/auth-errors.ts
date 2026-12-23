/** Turns Better Auth error codes from the ?error= query into plain English. */
export function authErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  switch (code.toUpperCase()) {
    case "EXPIRED_TOKEN":
    case "INVALID_TOKEN":
    case "ATTEMPTS_EXCEEDED":
      return "That sign in link has expired or was already used. Request a new one below.";
    case "ACCESS_DENIED":
      return "Sign in was cancelled. Try again, or use your email instead.";
    case "ACCOUNT_NOT_LINKED":
      return "This email already has a Scout account with another sign in method. Sign in that way, then connect this one in Settings.";
    case "EMAIL_NOT_FOUND":
    case "EMAIL_NOT_VERIFIED":
      return "We need a verified email to sign you in. Verify your primary email with the provider, or use your email instead.";
    case "ACCOUNT_ALREADY_LINKED_TO_DIFFERENT_USER":
      return "That account is already connected to a different Scout account.";
    case "UNABLE_TO_GET_USER_INFO":
      return "We couldn't read your profile from the provider. Please try again.";
    case "UNABLE_TO_LINK_ACCOUNT":
      return "We couldn't connect that account. Please try again.";
    default:
      return "We couldn't sign you in. Please try again.";
  }
}

/** Plain English for Better Auth error codes when disconnecting a sign in method. */
export function unlinkErrorMessage(code: string | null | undefined): string {
  switch (code) {
    case "LAST_SIGN_IN_METHOD":
      return "Keep at least one way to sign in. Connect another method first.";
    case "SESSION_NOT_FRESH":
      return "For your security, sign out and back in, then try again.";
    case "ACCOUNT_NOT_FOUND":
      return "That sign in method is not connected.";
    default:
      return "We couldn't disconnect that method. Please try again.";
  }
}
