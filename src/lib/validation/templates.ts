import { z } from "zod";
import { TEMPLATE_BY_ID, TEMPLATE_IDS } from "@/config/templates";

export const TEMPLATE_LIMITS = { subject: 150, body: 5000 } as const;

/** A workspace's edit to one template. Emails need a subject; messages and call scripts have none. */
export const templateEditSchema = z
  .object({
    templateId: z.enum(TEMPLATE_IDS, { error: "Pick a template." }),
    subject: z
      .string()
      .trim()
      .max(TEMPLATE_LIMITS.subject, `Subject must be at most ${TEMPLATE_LIMITS.subject} characters.`)
      .nullable()
      .default(null),
    body: z
      .string()
      .trim()
      .min(1, "Write the template text.")
      .max(TEMPLATE_LIMITS.body, `Template must be at most ${TEMPLATE_LIMITS.body} characters.`),
  })
  .transform((edit) => (TEMPLATE_BY_ID[edit.templateId].channel === "email" ? edit : { ...edit, subject: null }))
  .refine((edit) => TEMPLATE_BY_ID[edit.templateId].channel !== "email" || Boolean(edit.subject), {
    path: ["subject"],
    error: "Write a subject line.",
  });

export type TemplateEdit = z.output<typeof templateEditSchema>;
