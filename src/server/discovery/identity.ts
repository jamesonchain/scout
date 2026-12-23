import { distanceKm } from "@/lib/geo";

/** What identity checks read from a business. */
export type IdentityFields = {
  name: string;
  domain: string | null;
  phone: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
};

/** Two listings this close with the same name are the same place. */
export const SAME_PLACE_KM = 0.15;

const LEGAL_SUFFIXES = /\b(llc|l\.l\.c|inc|ltd|limited|plc|co|corp|corporation|company|gmbh|sarl|pty|pllc|pc)\b\.?/g;

const ADDRESS_WORDS: Record<string, string> = {
  street: "st",
  road: "rd",
  avenue: "ave",
  boulevard: "blvd",
  drive: "dr",
  lane: "ln",
  court: "ct",
  place: "pl",
  highway: "hwy",
  suite: "ste",
  north: "n",
  south: "s",
  east: "e",
  west: "w",
};

const plain = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ");

/** "The Smile Studio, LLC" → "smile studio". Empty when nothing is left. */
export function nameKey(name: string): string {
  return plain(name)
    .replace(LEGAL_SUFFIXES, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/^the /, "")
    .trim();
}

/** "701 Tillery Street, Unit 12" → "701 tillery st unit 12". */
export function addressKey(address: string | null): string {
  if (!address) return "";
  return plain(address)
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .map((word) => ADDRESS_WORDS[word] ?? word)
    .join(" ");
}

/**
 * The last nine digits, so "+44 161 496 0000" and "0161 496 0000" match.
 * Empty for anything too short to be a phone number.
 */
export function phoneKey(phone: string | null): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length >= 7 ? digits.slice(-9) : "";
}

/**
 * True when two listings are the same business: the same website, or the
 * same name with the same phone, the same address, or a spot within 150 m.
 * A listing without a website can match one with (OpenStreetMap often
 * lacks the site a map listing has); two different websites never match.
 */
export function sameBusiness(a: IdentityFields, b: IdentityFields): boolean {
  if (a.domain && b.domain) return a.domain === b.domain;
  const name = nameKey(a.name);
  if (!name || name !== nameKey(b.name)) return false;
  const phone = phoneKey(a.phone);
  if (phone && phone === phoneKey(b.phone)) return true;
  const address = addressKey(a.address);
  if (address && address === addressKey(b.address)) return true;
  if (a.latitude !== null && a.longitude !== null && b.latitude !== null && b.longitude !== null) {
    return distanceKm({ lat: a.latitude, lng: a.longitude }, { lat: b.latitude, lng: b.longitude }) <= SAME_PLACE_KM;
  }
  return false;
}

/**
 * A stable key for a business without a website, used to keep one row per
 * business in the global cache: its name plus its phone, else its address,
 * else its spot to about 100 m. Null when the name is empty or there is
 * nothing to pin it to.
 */
export function businessFingerprint(b: IdentityFields): string | null {
  const name = nameKey(b.name);
  if (!name) return null;
  const phone = phoneKey(b.phone);
  if (phone) return `${name}|t:${phone}`;
  const address = addressKey(b.address);
  if (address) return `${name}|a:${address}`;
  if (b.latitude !== null && b.longitude !== null) return `${name}|g:${b.latitude.toFixed(3)},${b.longitude.toFixed(3)}`;
  return null;
}

/**
 * Groups listings that describe the same business. A listing joins a group
 * when it matches any member, and groups that both match are merged, so
 * A≈B and B≈C put all three together. Order within and between groups
 * follows the input.
 */
export function groupSameBusinesses<T extends IdentityFields>(items: T[]): T[][] {
  const parent = items.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)));
  const byDomain = new Map<string, number>();
  const byName = new Map<string, number[]>();

  items.forEach((item, i) => {
    if (item.domain) {
      const seen = byDomain.get(item.domain);
      if (seen !== undefined) parent[find(i)] = find(seen);
      else byDomain.set(item.domain, i);
    }
    const name = nameKey(item.name);
    if (!name) return;
    const candidates = byName.get(name) ?? [];
    for (const j of candidates) {
      if (sameBusiness(item, items[j]!)) parent[find(i)] = find(j);
    }
    candidates.push(i);
    byName.set(name, candidates);
  });

  const groups = new Map<number, T[]>();
  items.forEach((item, i) => {
    const root = find(i);
    const group = groups.get(root);
    if (group) group.push(item);
    else groups.set(root, [item]);
  });
  return [...groups.values()];
}

