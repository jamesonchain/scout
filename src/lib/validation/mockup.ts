import { z } from "zod";
import { MOCKUP_LAYOUTS, MOCKUP_SECTIONS } from "@/lib/mockups/types";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a color.");
const text = (max: number, label: string) => z.string().trim().min(1, `Add ${label}.`).max(max, `Keep ${label} under ${max} characters.`);

/** A mockup as the editor saves it. */
export const mockupContentSchema = z.object({
  headline: text(90, "a headline"),
  subheadline: text(220, "a line under the headline"),
  ctaLabel: text(30, "a button label"),
  primary: hex,
  accent: hex,
  layout: z.enum(MOCKUP_LAYOUTS),
  sections: z
    .array(z.object({ key: z.enum(MOCKUP_SECTIONS), enabled: z.boolean() }))
    .length(MOCKUP_SECTIONS.length)
    .refine((list) => new Set(list.map((s) => s.key)).size === MOCKUP_SECTIONS.length, "Each section once."),
  servicesTitle: text(40, "a heading for the services"),
  services: z.array(z.object({ title: text(60, "a service name"), description: z.string().trim().max(160, "Keep each description under 160 characters.") })).min(1).max(6),
  about: z.string().trim().max(600, "Keep the about text under 600 characters."),
});
