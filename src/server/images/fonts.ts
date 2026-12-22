import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

export type FontWeight = 400 | 500 | 600 | 700;

export type ImageFont = {
  name: string;
  data: ArrayBuffer;
  weight: FontWeight;
  style: "normal";
};

const FONT_DIR = path.join(process.cwd(), "assets", "fonts");

const GEIST_FILES: Record<FontWeight, string> = {
  400: "Geist-Regular.ttf",
  500: "Geist-Medium.ttf",
  600: "Geist-SemiBold.ttf",
  700: "Geist-Bold.ttf",
};

const toArrayBuffer = (buffer: Buffer) =>
  buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;

let geist: Promise<ImageFont[]> | null = null;

/** Geist Sans in four weights plus Geist Mono Medium, read once per process. */
export function loadGeistFonts(): Promise<ImageFont[]> {
  geist ??= Promise.all([
    ...Object.entries(GEIST_FILES).map(async ([weight, file]) => ({
      name: "Geist",
      data: toArrayBuffer(await readFile(path.join(FONT_DIR, file))),
      weight: Number(weight) as FontWeight,
      style: "normal" as const,
    })),
    readFile(path.join(FONT_DIR, "GeistMono-Medium.ttf")).then((data) => ({
      name: "Geist Mono",
      data: toArrayBuffer(data),
      weight: 500 as const,
      style: "normal" as const,
    })),
  ]).catch((error) => {
    geist = null;
    throw error;
  });
  return geist;
}

/** Absolute path of a bundled font file, for renderers that take paths. */
export function bundledFontPath(file: string): string {
  return path.join(FONT_DIR, file);
}
