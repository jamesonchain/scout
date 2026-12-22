/** Return shape for server actions used by forms. */
export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; error?: string; fieldErrors?: Record<string, string> };

export const ok = (message?: string): ActionResult => ({ ok: true, message });
export const fail = (error: string): ActionResult => ({ ok: false, error });
export const invalid = (fieldErrors: Record<string, string>): ActionResult => ({
  ok: false,
  fieldErrors,
});
