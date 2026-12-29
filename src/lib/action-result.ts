/** Return shape for server actions used by forms. */
export type ActionResult =
  | { ok: true; message?: string }
  | {
      ok: false;
      error?: string;
      fieldErrors?: Record<string, string>;
      code?: ActionErrorCode;
      /** What the form sent, so a failed save can refill every field with what was typed. */
      values?: Record<string, string>;
    };

/** Failures the UI offers a specific way out of. */
export type ActionErrorCode = "no_credits";

export const ok = (message?: string): ActionResult => ({ ok: true, message });
export const fail = (error: string, code?: ActionErrorCode): ActionResult =>
  code ? { ok: false, error, code } : { ok: false, error };
export const invalid = (fieldErrors: Record<string, string>): ActionResult => ({
  ok: false,
  fieldErrors,
});

/**
 * A form's text fields as sent, for handing back with a failure. Files and
 * React's own hidden fields ($ACTION_…) are left out. A checkbox that was
 * off is simply missing, the same as in the form data.
 */
export function submittedValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [name, value] of formData.entries()) {
    if (typeof value === "string" && !name.startsWith("$ACTION")) values[name] = value;
  }
  return values;
}

/** The same result, with what the form sent attached when it failed. */
export function keepValues(result: ActionResult, formData: FormData): ActionResult {
  return result.ok ? result : { ...result, values: submittedValues(formData) };
}
