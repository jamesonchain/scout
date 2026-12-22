import { errors } from "@polar-sh/sdk/2026-10";

/**
 * True when Polar refused a checkout because of the buyer's email. Polar
 * checks that the domain accepts mail, so some real addresses fail; the
 * checkout can then go ahead without it and the buyer types one in.
 */
export function isRejectedEmailError(error: unknown): boolean {
  if (!(error instanceof errors.HTTPValidationError)) return false;
  return (error.error.detail ?? []).some((issue) => issue.loc.includes("customer_email"));
}
