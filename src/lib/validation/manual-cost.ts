import { z } from "zod";
import { MANUAL_COST_CATEGORIES } from "@/config/admin";
import { parseMoneyInput } from "@/lib/money";

/** Largest single cost accepted by hand: $100,000. */
export const MAX_MANUAL_COST_CENTS = 10_000_000;

const isoDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);

/** A cost paid outside the app, as typed into the /admin costs form. */
export function manualCostSchema(today: string) {
  return z.object({
    incurredOn: z
      .string()
      .trim()
      .refine((v) => {
        try {
          return isoDay(v);
        } catch {
          return false;
        }
      }, "Pick the day the cost was paid.")
      .refine((v) => v <= today, "That day has not happened yet."),
    category: z.enum(MANUAL_COST_CATEGORIES, { error: "Choose a category." }),
    description: z
      .string()
      .trim()
      .min(2, "Say what the cost was for.")
      .max(200, "Keep the description under 200 characters."),
    amount: z
      .string()
      .transform((v, ctx) => {
        const cents = parseMoneyInput(v);
        if (cents === null || cents <= 0) {
          ctx.addIssue({ code: "custom", message: "Enter an amount in dollars, like 49 or 12.50." });
          return z.NEVER;
        }
        if (cents > MAX_MANUAL_COST_CENTS) {
          ctx.addIssue({ code: "custom", message: "That is more than $100,000. Split it into smaller entries." });
          return z.NEVER;
        }
        return cents;
      }),
  });
}

export type ManualCostInput = z.output<ReturnType<typeof manualCostSchema>>;
