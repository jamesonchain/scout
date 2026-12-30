import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import type { Mockup } from "@/db/schema";
import { mix, parseHex, readableTextOn, toHex } from "@/lib/color";
import { fetchRemoteImage } from "@/server/images/remote-image";
import { registerPdfFonts } from "./fonts";
import { MockupDocument } from "./mockup-document";

/** Renders a mockup to PDF bytes, with the listing's photo when it loads. */
export async function renderMockupPdf(mockup: Pick<Mockup, "kind" | "content" | "facts">): Promise<Uint8Array> {
  registerPdfFonts();
  const primary = parseHex(mockup.content.primary) ?? { r: 29, g: 78, b: 216 };
  const accent = parseHex(mockup.content.accent) ?? primary;
  const image = mockup.facts.photoUrl ? await fetchRemoteImage(mockup.facts.photoUrl) : null;
  const photo =
    image && (image.contentType === "image/jpeg" || image.contentType === "image/png")
      ? { data: Buffer.from(image.bytes), format: image.contentType === "image/png" ? ("png" as const) : ("jpg" as const) }
      : null;
  const buffer = await renderToBuffer(
    <MockupDocument
      kind={mockup.kind}
      content={mockup.content}
      facts={mockup.facts}
      onPrimary={readableTextOn(primary)}
      tint={toHex(mix(accent, { r: 255, g: 255, b: 255 }, 0.78))}
      photo={photo}
    />,
  );
  return new Uint8Array(buffer);
}
