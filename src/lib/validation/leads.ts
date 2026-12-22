import { z } from "zod";
import { leadsViewSchema } from "@/lib/leads/view-state";

export const NOTES_MAX = 5_000;

export const savedViewSchema = z.object({
  name: z.string().trim().min(1, "Name the view.").max(40, "Keep the name under 40 characters."),
  state: leadsViewSchema,
});

export const leadNotesSchema = z.object({
  leadId: z.string().regex(/^lead_[A-Za-z0-9]+$/),
  notes: z.string().max(NOTES_MAX, `Notes can be up to ${NOTES_MAX.toLocaleString("en-US")} characters.`),
});
