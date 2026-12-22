import "server-only";
import { Resvg } from "@resvg/resvg-js";
import type { ReactNode } from "react";
import satori from "satori";
import type { ImageFont } from "./fonts";

export type RenderOptions = {
  width: number;
  height: number;
  fonts: ImageFont[];
  /** Output scale; 2 gives a sharp image on high density screens. */
  scale?: number;
};

/** Renders JSX to SVG with Satori, then to PNG with resvg. */
export async function renderPng(element: ReactNode, options: RenderOptions): Promise<Uint8Array> {
  const scale = options.scale ?? 1;
  const svg = await satori(element, {
    width: options.width,
    height: options.height,
    fonts: options.fonts,
    pointScaleFactor: scale,
  });
  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: Math.round(options.width * scale) },
    font: { loadSystemFonts: false },
  })
    .render()
    .asPng();
  return new Uint8Array(png);
}
