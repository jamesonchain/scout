export type FoundContact = {
  type: "phone" | "email" | "social" | "address" | "website";
  value: string;
  /** Where Scout found it: the listing, the website or the brand profile. */
  source: "listing" | "website" | "brand";
  /** For socials, the network, e.g. "instagram". */
  label?: string;
  href?: string;
};

type Input = {
  business: { phone: string | null; email: string | null; address: string | null; website: string | null };
  site?: { phoneLinks: string[]; emailLinks: string[]; socials: { type: string; url: string }[] } | null;
  brand?: { socials: { type: string; url: string }[] } | null;
};

const digits = (value: string) => value.replace(/[^\d]/g, "").replace(/^1(?=\d{10}$)/, "");

/**
 * Every way to reach a business that Scout found, without duplicates:
 * phone numbers compare by digits, emails case-insensitively, socials by
 * network.
 */
export function collectContacts({ business, site, brand }: Input): FoundContact[] {
  const out: FoundContact[] = [];
  const phones = new Set<string>();
  const emails = new Set<string>();
  const networks = new Set<string>();

  const addPhone = (value: string, source: FoundContact["source"]) => {
    const key = digits(value);
    if (key.length < 7 || phones.has(key)) return;
    phones.add(key);
    out.push({ type: "phone", value, source, href: `tel:${value.replace(/[^\d+]/g, "")}` });
  };
  const addEmail = (value: string, source: FoundContact["source"]) => {
    const key = value.trim().toLowerCase();
    if (!key.includes("@") || emails.has(key)) return;
    emails.add(key);
    out.push({ type: "email", value: key, source, href: `mailto:${key}` });
  };
  const addSocial = (social: { type: string; url: string }, source: FoundContact["source"]) => {
    const network = social.type.toLowerCase();
    if (networks.has(network) || !/^https?:\/\//.test(social.url)) return;
    networks.add(network);
    out.push({ type: "social", value: social.url, label: network, source, href: social.url });
  };

  if (business.phone) addPhone(business.phone, "listing");
  for (const phone of site?.phoneLinks ?? []) addPhone(phone, "website");
  if (business.email) addEmail(business.email, "listing");
  for (const email of site?.emailLinks ?? []) addEmail(email, "website");
  if (business.address) out.push({ type: "address", value: business.address, source: "listing" });
  for (const social of site?.socials ?? []) addSocial(social, "website");
  for (const social of brand?.socials ?? []) addSocial(social, "brand");
  return out;
}
