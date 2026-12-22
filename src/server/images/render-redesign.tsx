import "server-only";
import { imageSize } from "@/lib/image-size";
import type { RedesignCopy } from "@/lib/reports/redesign-copy";
import type { ResolvedTheme } from "@/lib/reports/theme";
import { loadBrandFont } from "./brand-font";
import { loadGeistFonts } from "./fonts";
import { REDESIGN_HEIGHT, REDESIGN_WIDTH, RedesignPreview } from "./redesign-preview";
import { fetchRemoteImage } from "./remote-image";
import { renderPng } from "./render";

export type RenderRedesignInput = {
  businessName: string;
  copy: RedesignCopy;
  theme: ResolvedTheme;
  phone: string | null;
  /** Brand heading font family from the brand kit. */
  headingFont: string | null;
};

/**
 * Renders the redesign preview PNG: the prospect's logo, colors and heading
 * font when they can be loaded, Geist and a lettermark otherwise.
 */
export async function renderRedesignImage(input: RenderRedesignInput): Promise<Uint8Array> {
  const [geist, brandFont, logoImage] = await Promise.all([
    loadGeistFonts(),
    loadBrandFont(input.headingFont),
    input.theme.logoUrl ? fetchRemoteImage(input.theme.logoUrl) : Promise.resolve(null),
  ]);

  const size = logoImage ? imageSize(logoImage.bytes, logoImage.contentType) : null;
  const logo = logoImage && size ? { src: logoImage.dataUrl, ...size } : null;
  const headingFont = brandFont ? brandFont[0].name : "Geist";

  return renderPng(
    <RedesignPreview
      businessName={input.businessName}
      copy={input.copy}
      theme={input.theme}
      logo={logo}
      phone={input.phone}
      headingFont={headingFont}
    />,
    { width: REDESIGN_WIDTH, height: REDESIGN_HEIGHT, fonts: [...geist, ...(brandFont ?? [])] },
  );
}
