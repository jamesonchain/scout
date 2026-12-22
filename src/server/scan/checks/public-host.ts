import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

type Lookup = (host: string) => Promise<{ address: string }[]>;

const defaultLookup: Lookup = (host) => lookup(host, { all: true, verbatim: true });

/** True for loopback, private, link-local, CGNAT and other non-public ranges. */
export function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 6) {
    const value = address.toLowerCase();
    if (value === "::" || value === "::1") return true;
    if (value.startsWith("::ffff:")) return isPrivateAddress(value.slice(7));
    return /^(fc|fd|fe8|fe9|fea|feb)/.test(value);
  }
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return true;
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

/**
 * Resolves a prospect's host and confirms every address is public before the
 * server fetches it directly. Business websites come from third-party
 * listings, so a hostile listing must not point Scout at internal services.
 */
export async function isPublicHost(host: string, resolve: Lookup = defaultLookup): Promise<boolean> {
  if (isIP(host)) return !isPrivateAddress(host);
  try {
    const addresses = await resolve(host);
    return addresses.length > 0 && addresses.every(({ address }) => !isPrivateAddress(address));
  } catch {
    return false;
  }
}
