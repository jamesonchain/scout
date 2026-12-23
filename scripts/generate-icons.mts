/**
 * Builds every app icon from the brand SVGs in ./brand:
 *
 *   src/app/icon.svg        favicon.svg, the main icon
 *   src/app/favicon.ico     favicon.svg at 16, 32 and 48 px
 *   src/app/apple-icon.png  the app icon at 180 px
 *   public/icon-192.png     the app icon at 192 px (web manifest)
 *   public/icon-512.png     the app icon at 512 px (web manifest)
 *
 * The app icon is drawn full bleed: iOS and Android round the corners
 * themselves. The brand files carry content credentials (C2PA) metadata that
 * is several times the size of the drawing, so the served copies leave it
 * out; the originals in ./brand keep it.
 *
 * Run with `pnpm brand:icons` after changing a brand file.
 */
import { readFile, writeFile } from "node:fs/promises";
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

const favicon = stripMetadata(await read("brand/favicon.svg"));
// Square corners: the platforms apply their own mask.
const appIcon = stripMetadata(await read("brand/scout-app-icon.svg")).replace(/(<rect[^>]*?)\s+rx="[^"]*"/, "$1");

await write("src/app/icon.svg", `${favicon.trim()}\n`);
await write("src/app/favicon.ico", ico([16, 32, 48].map((size) => ({ size, data: png(favicon, size) }))));
await write("src/app/apple-icon.png", png(appIcon, 180));
await write("public/icon-192.png", png(appIcon, 192));
await write("public/icon-512.png", png(appIcon, 512));

console.log("Icons written.");
