export type ImageSize = { width: number; height: number };

function pngSize(b: Uint8Array): ImageSize | null {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (b.length < 24 || !signature.every((v, i) => b[i] === v)) return null;
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

function gifSize(b: Uint8Array): ImageSize | null {
  if (b.length < 10 || String.fromCharCode(...b.subarray(0, 3)) !== "GIF") return null;
  return { width: b[6] | (b[7] << 8), height: b[8] | (b[9] << 8) };
}

function jpegSize(b: Uint8Array): ImageSize | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    const length = (b[i + 2] << 8) | b[i + 3];
    // Start of frame markers carry the dimensions (C4, C8 and CC are not frames).
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8] };
    }
    i += 2 + length;
  }
  return null;
}

function svgSize(b: Uint8Array): ImageSize | null {
  const text = new TextDecoder().decode(b.subarray(0, 4096));
  const tag = /<svg\b[^>]*>/i.exec(text)?.[0];
  if (!tag) return null;
  const attr = (name: string) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']+)["']`, "i").exec(tag)?.[1];
  const px = (value: string | undefined) => {
    const n = value && /^\s*[\d.]+(px)?\s*$/.test(value) ? Number.parseFloat(value) : NaN;
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  const width = px(attr("width"));
  const height = px(attr("height"));
  if (width && height) return { width, height };
  const box = attr("viewBox")?.trim().split(/[\s,]+/).map(Number);
  if (box && box.length === 4 && box[2] > 0 && box[3] > 0) return { width: box[2], height: box[3] };
  return null;
}

/** Intrinsic size of a PNG, JPEG, GIF or SVG; null when it cannot be read. */
export function imageSize(bytes: Uint8Array, contentType: string): ImageSize | null {
  const size =
    contentType === "image/png"
      ? pngSize(bytes)
      : contentType === "image/jpeg"
        ? jpegSize(bytes)
        : contentType === "image/gif"
          ? gifSize(bytes)
          : contentType === "image/svg+xml"
            ? svgSize(bytes)
            : null;
  return size && size.width > 0 && size.height > 0 ? size : null;
}
