import "server-only";
import { Font } from "@react-pdf/renderer";
import { bundledFontPath } from "@/server/images/fonts";

let registered = false;

/** Registers Geist and Geist Mono with React PDF once per process. */
export function registerPdfFonts() {
  if (registered) return;
  Font.register({
    family: "Geist",
    fonts: [
      { src: bundledFontPath("Geist-Regular.ttf"), fontWeight: 400 },
      { src: bundledFontPath("Geist-Medium.ttf"), fontWeight: 500 },
      { src: bundledFontPath("Geist-SemiBold.ttf"), fontWeight: 600 },
      { src: bundledFontPath("Geist-Bold.ttf"), fontWeight: 700 },
    ],
  });
  Font.register({ family: "Geist Mono", src: bundledFontPath("GeistMono-Medium.ttf"), fontWeight: 500 });
  // Words are never split with hyphens: a report reads better with ragged lines.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}
