import { z } from "zod";
import { MAX_MONEY_CENTS, parseMoneyInput, sumCents } from "@/lib/money";

export const PROPOSAL_LIMITS = {
  title: 120,
  summary: 1_500,
  itemTitle: 120,
  itemDescription: 400,
  items: 20,
  timeline: 300,
  terms: 4_000,
} as const;

const price = z.string().transform((value, ctx) => {
  const cents = parseMoneyInput(value);
  if (cents === null || cents > MAX_MONEY_CENTS) {
    ctx.addIssue({ code: "custom", message: "Enter a price like 1500 or 1,500.00." });
    return z.NEVER;
  }
  return cents;
});

/** What the proposal builder sends: strings as typed. Validation messages are shown next to the fields. */
export const proposalFormSchema = z
  .object({
    title: z.string().trim().min(3, "Give the proposal a title.").max(PROPOSAL_LIMITS.title, "Keep the title shorter."),
    summary: z.string().trim().max(PROPOSAL_LIMITS.summary, "Keep the summary under 1,500 characters."),
    items: z
      .array(
        z.object({
          title: z.string().trim().min(1, "Name this item.").max(PROPOSAL_LIMITS.itemTitle, "Keep the item name shorter."),
          description: z
            .string()
            .trim()
            .max(PROPOSAL_LIMITS.itemDescription, "Keep the description under 400 characters."),
          price,
        }),
      )
      .min(1, "Add at least one item.")
      .max(PROPOSAL_LIMITS.items, "Use 20 items or fewer."),
    timeline: z.string().trim().max(PROPOSAL_LIMITS.timeline, "Keep the timeline under 300 characters."),
    terms: z.string().trim().max(PROPOSAL_LIMITS.terms, "Keep the terms under 4,000 characters."),
    validDays: z.coerce.number().int().min(1, "Allow at least 1 day.").max(90, "Proposals can stay open up to 90 days."),
  })
  .transform((form) => {
    const scopeItems = form.items.map((item) => ({
      title: item.title,
      ...(item.description ? { description: item.description } : {}),
      priceCents: item.price,
    }));
    return {
      title: form.title,
      summary: form.summary || null,
      scopeItems,
      totalCents: sumCents(scopeItems),
      timeline: form.timeline || null,
      terms: form.terms || null,
      validDays: form.validDays,
    };
  })
  .refine((proposal) => proposal.totalCents <= MAX_MONEY_CENTS, {
    message: "The total is too large.",
    path: ["items"],
  });

export type ProposalFormInput = z.input<typeof proposalFormSchema>;
export type ProposalUpdate = z.output<typeof proposalFormSchema>;

/** Field path of a validation issue, as the builder names its fields: "title" or "items.2.price". */
export function issuePath(path: PropertyKey[]): string {
  return path.map(String).join(".");
}
