/** Return shape for server actions used by forms. */
export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; error?: string; fieldErrors?: Record<string, string>; code?: ActionErrorCode };

/** Failures the UI offers a specific way out of. */
export type ActionErrorCode = "no_credits";

export const ok = (message?: string): ActionResult => ({ ok: true, message });
export const fail = (error: string, code?: ActionErrorCode): ActionResult =>
  code ? { ok: false, error, code } : { ok: false, error };
export const invalid = (fieldErrors: Record<string, string>): ActionResult => ({
  ok: false,
  fieldErrors,
});
