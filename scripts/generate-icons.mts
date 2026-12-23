/**
 * Builds every app icon from the brand SVGs in ./brand:
 *
 *   src/app/icon.svg        favicon.svg, the main icon
 *   src/app/favicon.ico     favicon.svg at 16, 32 and 48 px
 *   src/app/apple-icon.png  the app icon at 180 px
 *   public/icon-192.png     the app icon at 192 px (web manifest)
 *   public/icon-512.png     the app icon at 512 px (web manifest)
 *   public/brand/scout-logo-email.png
 *                           the full logo for light email backgrounds, at
 *                           3x for a 24 px tall image
 *
 * The app icon is drawn full bleed: iOS and Android round the corners
 * themselves. The brand files carry content credentials (C2PA) metadata that
 * is several times the size of the drawing, so the served copies leave it
 * out; the originals in ./brand keep it.
 *
 * Run with `pnpm brand:icons` after changing a brand file.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { Resvg } from "@resvg/resvg-js";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFile(new URL(path, root), "utf8");
const write = (path: string, data: string | Buffer) => writeFile(new URL(path, root), data);

const stripMetadata = (svg: string) =>
  svg
    .replace(/<metadata>[\s\S]*?<\/metadata>/g, "")
    .replace(/\s+xmlns:c2pa="[^"]*"/, "");

function png(svg: string, size: number): Buffer {
  return new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng();
}

/** An .ico file holding PNG images, which every current browser reads. */
function ico(images: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // width (0 means 256)
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
    entry.writeUInt8(0, 2); // no palette
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

/**
 * The wordmark as the <Logo> component draws it: the S, as tall as Geist
 * Bold's "t" (0.662em plus 0.012em overshoot), then "cout" at -0.05em
 * tracking. Drawn large, cropped to its ink, then scaled to `height`.
 */
async function wordmark(height: number): Promise<Buffer> {
  const [path] = /d="([^"]+)"/.exec(await read("brand/scout-mark-on-light.svg"))!.slice(1);
  const f = 200;
  const sHeight = f * 0.674;
  const sWidth = (sHeight * 51) / 78;
  const baseline = f;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${f * 4}" height="${f * 1.4}">
<svg x="0" y="${baseline + f * 0.012 - sHeight}" width="${sWidth}" height="${sHeight}" viewBox="21 9 51 78">
<path d="${path}" fill="none" stroke="#F97316" stroke-width="14" stroke-linecap="round"/>
<circle cx="31" cy="70" r="10" fill="#09090B"/></svg>
<text x="${sWidth + f * 0.002}" y="${baseline}" font-family="Geist" font-weight="700" font-size="${f}" letter-spacing="${-0.05 * f}" fill="#09090B">cout</text>
</svg>`;
  const font = { fontFiles: [new URL("assets/fonts/Geist-Bold.ttf", root).pathname], loadSystemFonts: false };
  const large = new Resvg(svg, { font });
  const bbox = large.getBBox()!;
  large.cropByBBox(bbox);
  const cropped = large.render().asPng();
  // Re-render the cropped image at the target height.
  const width = Math.round((bbox.width / bbox.height) * height);
  const scaled = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><image width="${width}" height="${height}" href="data:image/png;base64,${cropped.toString("base64")}"/></svg>`;
  return new Resvg(scaled).render().asPng();
}

const favicon = stripMetadata(await read("brand/favicon.svg"));
// Square corners: the platforms apply their own mask.
const appIcon = stripMetadata(await read("brand/scout-app-icon.svg")).replace(/(<rect[^>]*?)\s+rx="[^"]*"/, "$1");

await write("src/app/icon.svg", `${favicon.trim()}\n`);
await write("src/app/favicon.ico", ico([16, 32, 48].map((size) => ({ size, data: png(favicon, size) }))));
await write("src/app/apple-icon.png", png(appIcon, 180));
await write("public/icon-192.png", png(appIcon, 192));
await write("public/icon-512.png", png(appIcon, 512));
await mkdir(new URL("public/brand/", root), { recursive: true });
await write("public/brand/scout-logo-email.png", await wordmark(72));

console.log("Icons written.");
