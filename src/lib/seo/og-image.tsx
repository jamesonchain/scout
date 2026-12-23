import "server-only";
import { ImageResponse } from "next/og";
import { BRAND_ORANGE, S_PATH, S_VIEWBOX } from "@/components/brand/logo";
import { siteDomain } from "@/config/site";
import { opportunityTone } from "@/lib/score";
import { loadGeistFonts } from "@/server/images/fonts";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const ZINC_950 = "#09090b";
const ZINC_50 = "#fafafa";
const ZINC_200 = "#e4e4e7";
const ZINC_400 = "#a1a1aa";
const ZINC_800 = "#27272a";

export type OgImageInput = {
  /** The page title or tagline, under the logo. */
  title: string;
  /** Optional score shown under the title, in Geist Mono. */
  score?: { value: number; label: string };
  /** @deprecated The share card no longer shows it. */
  eyebrow?: string;
  /** @deprecated The share card no longer shows it. */
  description?: string;
};

const TONE_COLORS = { good: "#22c55e", fair: "#f59e0b", poor: "#ef4444" } as const;

/** Opportunity scores use the app's tones: a high score is a weak site, shown red. */
function scoreColor(value: number) {
  return TONE_COLORS[opportunityTone(value)];
}

/**
 * The full logo for Satori, which cannot align an image to a text baseline.
 * At line height 1, Geist's baseline sits 0.145em above the bottom of the
 * line, so the S is lifted by that less its 0.012em overshoot. Sizes match
 * the <Logo> component.
 */
function OgLogo({ fontSize }: { fontSize: number }) {
  const height = fontSize * 0.674;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", color: ZINC_50 }}>
      <svg
        viewBox={S_VIEWBOX}
        width={(height * 51) / 78}
        height={height}
        style={{ marginBottom: fontSize * 0.133, marginRight: fontSize * 0.002 }}
      >
        <path d={S_PATH} fill="none" stroke={BRAND_ORANGE} strokeWidth="14" strokeLinecap="round" />
        <circle cx="31" cy="70" r="10" fill={ZINC_50} />
      </svg>
      <span style={{ fontSize, fontWeight: 700, letterSpacing: "-0.05em", lineHeight: 1 }}>cout</span>
    </div>
  );
}

/**
 * Scout's share card, after brand/og-image-1200x630.png: near-black, the
 * full logo, the page title and the domain in orange, all centered.
 */
export async function ogImage({ title, score }: OgImageInput) {
  const fonts = await loadGeistFonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 44,
          padding: "0 96px",
          backgroundColor: ZINC_950,
          fontFamily: "Geist",
          textAlign: "center",
        }}
      >
        <OgLogo fontSize={score ? 104 : 128} />
        <span
          style={{
            fontSize: title.length > 60 ? 40 : 46,
            fontWeight: 500,
            letterSpacing: "-0.02em",
            lineHeight: 1.2,
            color: ZINC_200,
            maxWidth: 960,
          }}
        >
          {title}
        </span>
        {score ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "12px 24px",
              border: `1px solid ${ZINC_800}`,
              borderRadius: 999,
            }}
          >
            <span style={{ fontFamily: "Geist Mono", fontSize: 40, color: scoreColor(score.value) }}>{score.value}</span>
            <span style={{ fontSize: 24, color: ZINC_400 }}>{score.label}</span>
          </div>
        ) : null}
        <span style={{ fontSize: 30, fontWeight: 600, color: BRAND_ORANGE }}>{siteDomain()}</span>
      </div>
    ),
    { ...OG_SIZE, fonts: fonts.map(({ name, data, weight, style }) => ({ name, data, weight, style })) },
  );
}
