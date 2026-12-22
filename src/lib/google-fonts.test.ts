import { describe, expect, it } from "vitest";
import { cleanFontFamily, googleFontCssUrl, parseFontFaces } from "./google-fonts";

describe("cleanFontFamily", () => {
  it("takes the first family of a stack and strips quotes", () => {
    expect(cleanFontFamily(`"Playfair Display", Georgia, serif`)).toBe("Playfair Display");
    expect(cleanFontFamily("  Lora  ")).toBe("Lora");
  });

  it("rejects system fonts, generic names and odd input", () => {
    for (const raw of ["Arial", "Helvetica Neue", "sans-serif", "", "Font<script>", "x".repeat(80)]) {
      expect(cleanFontFamily(raw)).toBeNull();
    }
  });
});

describe("googleFontCssUrl", () => {
  it("encodes the family and sorts unique weights", () => {
    expect(googleFontCssUrl("Playfair Display", [700, 400, 700])).toBe(
      "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&display=swap",
    );
  });
});

describe("parseFontFaces", () => {
  it("reads truetype sources with their weights", () => {
    const css = `@font-face {
  font-family: 'Lora';
  font-weight: 600;
  src: url(https://fonts.gstatic.com/s/lora/a.ttf) format('truetype');
}
@font-face {
  font-family: 'Lora';
  font-weight: 700;
  src: url(https://fonts.gstatic.com/s/lora/b.ttf) format('truetype');
}`;
    expect(parseFontFaces(css)).toEqual([
      { weight: 600, url: "https://fonts.gstatic.com/s/lora/a.ttf" },
      { weight: 700, url: "https://fonts.gstatic.com/s/lora/b.ttf" },
    ]);
  });

  it("skips woff2 and sources from other hosts", () => {
    const css = `@font-face { font-weight: 400; src: url(https://fonts.gstatic.com/a.woff2) format('woff2'); }
@font-face { font-weight: 400; src: url(https://evil.example/a.ttf) format('truetype'); }`;
    expect(parseFontFaces(css)).toEqual([]);
  });
});
