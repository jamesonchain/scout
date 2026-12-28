import { z } from "zod";
import { DEFAULT_RADIUS_KM, RADIUS_OPTIONS_KM } from "@/config/search";

const text = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`)
    .transform((v) => v.replace(/\s+/g, " "));

export const searchSchema = z.object({
  niche: text("Niche", 2, 60),
  location: text("Location", 2, 100),
  // An empty field means "not chosen", not 0 (the whole area), so it is read as missing.
  radiusKm: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.coerce
      .number()
      .int()
      .refine((v) => (RADIUS_OPTIONS_KM as readonly number[]).includes(v), "Choose a radius from the list.")
      .default(DEFAULT_RADIUS_KM),
  ),
  /** The city picked from the suggestions (a GeoNames id); empty when the text was typed. */
  placeId: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.coerce.number().int().positive().optional(),
  ),
});

export type SearchInput = z.input<typeof searchSchema>;
export type SearchData = z.output<typeof searchSchema>;
