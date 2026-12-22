/** Where Scout keeps screenshots, page copies, PDFs and generated images. */
export interface FileStorage {
  readonly name: "r2" | "database";
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<{ body: Uint8Array; contentType: string } | null>;
  /** A URL anyone can open, for screenshots on public reports. */
  publicUrl(key: string): string;
}

/** Keys are path-like and safe: letters, digits, dashes, dots and slashes, no "..". */
export function isValidStorageKey(key: string): boolean {
  return /^[a-z0-9][a-z0-9/_.-]{0,250}$/i.test(key) && !key.includes("..") && !key.includes("//");
}
