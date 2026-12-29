import type { ServiceId } from "@/config/onboarding";

/** How the sender signs, as templates read it. Blank fields are null and templates skip them. */
export type SenderProfile = {
  name: string | null;
  /** What they are, after "a": "web designer". */
  role: string | null;
  studioName: string | null;
  /** Where they work from. */
  city: string | null;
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

/** What each onboarding answer makes the person, finishing "I'm Ada, a …". */
export const SERVICE_ROLES: Record<ServiceId, string> = {
  web_design: "web designer",
  seo: "SEO specialist",
  web_development: "web developer",
  marketing: "marketing consultant",
};

/** The role when Scout knows nothing else: true of anyone pitching websites with Scout. */
export const ROLE_FALLBACK = "web designer";

/**
 * The profile templates use: what the person saved, with gaps filled from
 * what Scout already knows (their account name, the service they picked at
 * onboarding and the workspace price range). The workspace's name is never
 * used: it is a label like "James' workspace", not a business anyone sends as.
 * A role is only made up when the person gave neither a role nor a studio.
 */
export function senderWithDefaults(
  saved: Partial<SenderProfile> | null,
  known: { userName: string | null; serviceType: string | null; priceRange: string | null },
): SenderProfile {
  const studioName = saved?.studioName ?? null;
  const knownRole = SERVICE_ROLES[known.serviceType as ServiceId] ?? ROLE_FALLBACK;
  return {
    name: saved?.name ?? (known.userName?.trim() || null),
    role: saved?.role ?? (studioName ? null : knownRole),
    studioName,
    city: saved?.city ?? null,
    service: saved?.service ?? SERVICE_PHRASES[known.serviceType as ServiceId] ?? null,
    portfolioUrl: saved?.portfolioUrl ?? null,
    startingPrice: saved?.startingPrice ?? known.priceRange ?? null,
    signature: saved?.signature ?? null,
  };
}

/** True once the person has saved their name and a role or studio: enough for a message to sound like them. */
export function isSenderProfileComplete(saved: Partial<SenderProfile> | null): boolean {
  return Boolean(saved?.name?.trim() && (saved.role?.trim() || saved.studioName?.trim()));
}
