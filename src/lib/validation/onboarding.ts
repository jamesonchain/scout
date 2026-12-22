import { z } from "zod";
import { SERVICE_IDS } from "@/config/onboarding";

const trimmed = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`)
    .transform((v) => v.replace(/\s+/g, " "));

export const onboardingSchema = z.object({
  serviceType: z.enum(SERVICE_IDS, { error: "Choose the service you sell." }),
  niche: trimmed("Niche", 2, 60),
  city: trimmed("City", 2, 80),
});

export type OnboardingInput = z.input<typeof onboardingSchema>;
export type OnboardingData = z.output<typeof onboardingSchema>;
