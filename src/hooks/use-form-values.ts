"use client";

import type { ActionResult } from "@/lib/action-result";

/**
 * Refills a form after a failed save. React resets a form once its action
 * finishes, even when the save fails, so the fields would snap back to the
 * saved values and lose what was typed. The action hands back what was sent
 * (keepValues); this returns it with a key made from those values. Put the
 * key on the form, so its fields (selects and switches included) start
 * again from what was sent.
 *
 *   const form = useFormValues(state);
 *   <form key={form.key}> <Input name="city" defaultValue={form.value("city", saved.city)} />
 */
export function useFormValues(state: ActionResult | null) {
  const values = state && !state.ok ? state.values : undefined;
  return {
    key: values ? JSON.stringify(values) : "saved",
    values,
    /** What was typed into a field on the failed save, or the saved value. */
    value: (name: string, saved: string): string => (values ? (values[name] ?? "") : saved),
    /** Whether a checkbox or switch was on in the failed save, or its saved state. */
    checked: (name: string, saved: boolean): boolean => (values ? values[name] === "on" || values[name] === "true" : saved),
  };
}
