const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/**
 * Generates a random, URL-safe id with an optional readable prefix,
 * e.g. `newId("ws")` → "ws_4f9KxQ2mZ8pLr1aTcV0b".
 * Uses the Web Crypto API so it works on server and edge runtimes.
 */
export function newId(prefix?: string, length = 20): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let id = "";
  for (const byte of bytes) id += ALPHABET[byte % ALPHABET.length];
  return prefix ? `${prefix}_${id}` : id;
}

/** Short, unguessable slug for public URLs such as /r/[slug] and /p/[slug]. */
export function newSlug(length = 12): string {
  return newId(undefined, length);
}
