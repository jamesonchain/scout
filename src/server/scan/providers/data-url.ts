/** Decodes a base64 data URL, as Context.dev returns screenshots. Null when it is not one. */
export function decodeDataUrl(value: string | null | undefined): { bytes: Uint8Array; contentType: string } | null {
  const match = value?.match(/^data:([a-z]+\/[a-z0-9.+-]+);base64,([\s\S]+)$/i);
  if (!match) return null;
  const bytes = Uint8Array.from(Buffer.from(match[2], "base64"));
  return bytes.byteLength > 0 ? { bytes, contentType: match[1].toLowerCase() } : null;
}

/** File extension for an image content type. */
export function imageExtension(contentType: string): string {
  return { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[contentType] ?? "bin";
}
