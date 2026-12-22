import { z } from "zod";
import { MAX_MONEY_CENTS, parseMoneyInput } from "@/lib/money";
import { dateInputToDate } from "./next-step";

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => (value === "" ? null : value));

/** What the deal form sends. Strings, as typed; the schema turns them into stored values. */
export const dealFormSchema = z.object({
  title: z.string().trim().min(1, "Give the deal a name.").max(120, "Keep the name under 120 characters."),
  value: z
    .string()
    .transform((value, ctx) => {
      if (value.trim() === "") return 0;
      const cents = parseMoneyInput(value);
      if (cents === null || cents > MAX_MONEY_CENTS) {
        ctx.addIssue({ code: "custom", message: "Enter an amount like 1500 or 1,500.00." });
        return z.NEVER;
      }
      return cents;
    }),
  nextStep: optionalText(200, "Keep the next step under 200 characters."),
  nextStepAt: z.string().transform((value, ctx) => {
    if (value.trim() === "") return null;
    const date = dateInputToDate(value.trim());
    if (!date) {
      ctx.addIssue({ code: "custom", message: "Pick a valid date." });
      return z.NEVER;
    }
    return date;
  }),
  lostReason: optionalText(300, "Keep the reason under 300 characters."),
});

export type DealFormInput = z.input<typeof dealFormSchema>;
export type DealUpdate = z.output<typeof dealFormSchema>;
