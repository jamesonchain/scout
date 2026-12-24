import type { ServiceId } from "@/config/onboarding";

/** How the sender signs, as templates read it. Blank fields are null and templates skip them. */
export type SenderProfile = {
  name: string | null;
  studioName: string | null;
  service: string | null;
  portfolioUrl: string | null;
  startingPrice: string | null;
  signature: string | null;
};

/** What each onboarding answer does for a client, finishing the sentence "I …". */
export const SERVICE_PHRASES: Record<ServiceId, string> = {
  web_design: "build simple, fast websites for local businesses",
  seo: "help local businesses show up on Google",
  web_development: "build fast websites with online booking and contact forms",
  marketing: "help local businesses with their websites and marketing",
};

/**
 * The profile templates use: what the person saved, with gaps filled from
 * what Scout already knows (their account name, the workspace name, the
 * service they picked at onboarding and the workspace price range).
 */
export function senderWithDefaults(
  saved: Partial<SenderProfile> | null,
  known: { userName: string | null; workspaceName: string; serviceType: string | null; priceRange: string | null },
): SenderProfile {
  return {
    name: saved?.name ?? known.userName?.trim() ?? null,
    studioName: saved?.studioName ?? known.workspaceName,
    service: saved?.service ?? SERVICE_PHRASES[known.serviceType as ServiceId] ?? null,
    portfolioUrl: saved?.portfolioUrl ?? null,
    startingPrice: saved?.startingPrice ?? known.priceRange ?? null,
    signature: saved?.signature ?? null,
  };
}

/** True once the person has saved a name, studio and what they do: enough for a template to sound like them. */
export function isSenderProfileComplete(saved: Partial<SenderProfile> | null): boolean {
  return Boolean(saved?.name && saved.studioName && saved.service);
}
