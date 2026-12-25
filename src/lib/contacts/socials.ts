/** Networks Scout lists as a business's social profiles. */
export const SOCIAL_NETWORKS = ["facebook", "instagram", "linkedin", "x", "tiktok", "youtube"] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];

export type SocialProfile = { type: SocialNetwork; url: string };

const HOSTS: Record<SocialNetwork, RegExp> = {
  facebook: /^(www\.|m\.|business\.)?(facebook\.com|fb\.com)$/,
  instagram: /^(www\.)?instagram\.com$/,
  linkedin: /^([a-z]{2}\.|www\.)?linkedin\.com$/,
  x: /^(www\.|mobile\.)?(twitter\.com|x\.com)$/,
  tiktok: /^(www\.)?tiktok\.com$/,
  youtube: /^(www\.|m\.)?youtube\.com$/,
};

/** Paths that are posts, share buttons, logins or embeds rather than the business's own profile. */
const NOT_A_PROFILE =
  /^\/(sharer|share|sharing|intent|plugins|dialog|login|signup|tr|p|reel|reels|stories|explore|hashtag|search|watch|embed|home|groups|events|photo|photos|video|videos|status|i|help|legal|policies|privacy|about)(\/|\.php|$)/i;

/** Profiles worth listing: LinkedIn companies and people, any other network's named page. */
function isProfilePath(type: SocialNetwork, path: string): boolean {
  // Facebook's newer page links: /p/Clarke-Kent-Plumbing-100063674103366/ (on Instagram, /p/ is a post).
  if (type === "facebook" && /^\/p\/[\w.%-]+-\d{6,}\/?$/i.test(path)) return true;
  if (path.length <= 1 || NOT_A_PROFILE.test(path)) return false;
  if (type === "linkedin") return /^\/(company|in|school)\/[^/]+/i.test(path);
  if (type === "youtube") return /^\/(@[^/]+|c\/[^/]+|channel\/[^/]+|user\/[^/]+)/i.test(path);
  if (type === "facebook" && /^\/profile\.php$/i.test(path)) return true;
  return /^\/@?[\w.-]+\/?$/.test(path) || (type === "facebook" && /^\/(pages\/)?[\w.-]+(\/\d+)?\/?$/.test(path));
}

/**
 * The social profile a link points to, cleaned up, or null when it is not
 * a profile (a share button, a post, a login page) or not a network Scout
 * lists. Facebook's profile.php keeps its id; other query strings are dropped.
 */
export function socialProfile(link: string): SocialProfile | null {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(link) ? link : `https://${link}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const type = SOCIAL_NETWORKS.find((network) => HOSTS[network].test(host));
  if (!type) return null;
  const path = url.pathname.replace(/\/{2,}/g, "/");
  if (!isProfilePath(type, path)) return null;
  const id = type === "facebook" && /profile\.php$/i.test(path) ? url.searchParams.get("id") : null;
  if (type === "facebook" && /profile\.php$/i.test(path) && !id) return null;
  const clean = `https://${host.replace(/^(m|mobile)\./, "www.")}${path.replace(/\/$/, "")}${id ? `?id=${id}` : ""}`;
  return { type, url: clean };
}

const HANDLE_URLS: Partial<Record<SocialNetwork, (handle: string) => string>> = {
  facebook: (h) => `https://www.facebook.com/${h}`,
  instagram: (h) => `https://www.instagram.com/${h}`,
  x: (h) => `https://x.com/${h}`,
  tiktok: (h) => `https://www.tiktok.com/@${h}`,
};

/**
 * A profile from a listing's value, which may be a full link or just a
 * handle ("@smilestudio"). Handles are only trusted where the network has
 * one plain profile URL per handle.
 */
export function socialFromListing(type: SocialNetwork, value: string): SocialProfile | null {
  const text = value.trim();
  if (!text) return null;
  if (/[/.]/.test(text.replace(/^@/, "").replace(/\.[\w-]+$/, "")) || /^https?:/i.test(text)) {
    const profile = socialProfile(text);
    return profile?.type === type ? profile : null;
  }
  const handle = text.replace(/^@/, "");
  const build = HANDLE_URLS[type];
  return build && /^[\w.-]{2,60}$/.test(handle) ? { type, url: build(handle) } : null;
}

/**
 * The phone number in a WhatsApp click to chat link (wa.me/447700900123 or
 * api.whatsapp.com/send?phone=…), digits only, or null.
 */
export function whatsappNumber(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  let digits = "";
  if (host === "wa.me") digits = url.pathname.slice(1).split("/")[0] ?? "";
  else if (/^(api|web)\.whatsapp\.com$/.test(host) || host === "whatsapp.com") digits = url.searchParams.get("phone") ?? "";
  digits = digits.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}
