import { z } from "zod";
import { normalizeHex } from "@/lib/color";

const optionalUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(500, `${label} is too long.`)
    .transform((v) => (v === "" ? null : v))
    .pipe(
      z
        .url({ protocol: /^https?$/, error: `${label} must be a full link starting with https://` })
        .nullable(),
    );

export const workspaceSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workspace name must be at least 2 characters.")
    .max(60, "Workspace name must be at most 60 characters."),
});

export const profileSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(80, "Name must be at most 80 characters."),
});

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  role: z.enum(["admin", "member"], { error: "Choose a role." }),
});

export const brandingSettingsSchema = z.object({
  ctaName: z
    .string()
    .trim()
    .max(80, "Name must be at most 80 characters.")
    .transform((v) => (v === "" ? null : v)),
  ctaPhotoUrl: optionalUrl("Photo link"),
  bookingUrl: optionalUrl("Booking link"),
});

const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters.`)
    .transform((v) => (v === "" ? null : v.replace(/[ \t]+/g, " ")));

/** What the sender charges and the business details every outreach email carries. */
export const outreachSettingsSchema = z.object({
  priceRange: optionalText("Price range", 60),
  senderAddress: optionalText("Business address", 200),
});

/** How a teammate signs their outreach; every field is optional and templates skip blanks. */
export const senderProfileSchema = z.object({
  name: optionalText("Your name", 80),
  role: optionalText("Your role", 60),
  studioName: optionalText("Business or studio name", 80),
  city: optionalText("Your city", 80),
  service: optionalText("What you do", 120),
  portfolioUrl: optionalUrl("Portfolio link"),
  startingPrice: optionalText("Starting price", 60),
  signature: optionalText("Signature", 300),
});

export type SenderProfileInput = z.infer<typeof senderProfileSchema>;

/** Agency logo, color and the white label switch for reports and proposals. */
export const whiteLabelSettingsSchema = z.object({
  logoUrl: optionalUrl("Logo link"),
  brandColor: z
    .string()
    .trim()
    .refine((v) => v === "" || normalizeHex(v) !== null, "Use a hex color like #1d4ed8.")
    .transform((v) => (v === "" ? null : normalizeHex(v))),
  whiteLabel: z.boolean(),
});

/** Flattens Zod issues into one message per field for forms. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
