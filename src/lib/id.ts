const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/**
 * Generates a random, URL-safe id with an optional readable prefix,
 * e.g. `newId("ws")` → "ws_4f9KxQ2mZ8pLr1aTcV0b".
 * Uses the Web Crypto API so it works on server and edge runtimes.
 */
export function newId(prefix?: string, length = 20): string {
  // Rejection sampling: bytes >= 248 are discarded so every character is
  // equally likely (248 is the largest multiple of 62 below 256).
  let id = "";
  const bytes = new Uint8Array(length * 2);
  while (id.length < length) {
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte >= 248) continue;
      id += ALPHABET[byte % ALPHABET.length];
      if (id.length === length) break;
    }
  }
  return prefix ? `${prefix}_${id}` : id;
}

/** Short, unguessable slug for public URLs such as /r/[slug] and /p/[slug]. */
export function newSlug(length = 12): string {
  return newId(undefined, length);
}
