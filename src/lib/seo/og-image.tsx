import "server-only";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { opportunityTone } from "@/lib/score";
import { loadGeistFonts } from "@/server/images/fonts";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const ZINC_950 = "#09090b";
const ZINC_400 = "#a1a1aa";
const ZINC_800 = "#27272a";

export type OgImageInput = {
  /** Small label above the title, such as the page section. */
  eyebrow: string;
  title: string;
  description?: string;
  /** Optional score shown at the right, in Geist Mono. */
  score?: { value: number; label: string };
};

const TONE_COLORS = { good: "#22c55e", fair: "#f59e0b", poor: "#ef4444" } as const;

/** Opportunity scores use the app's tones: a high score is a weak site, shown red. */
function scoreColor(value: number) {
  return TONE_COLORS[opportunityTone(value)];
}

/** Scout's Open Graph card: dark zinc, the viewfinder mark, one headline. */
export async function ogImage({ eyebrow, title, description, score }: OgImageInput) {
  const fonts = await loadGeistFonts();
  const host = new URL(siteConfig.url).host;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          backgroundColor: ZINC_950,
          backgroundImage: `radial-gradient(circle at 100% 0%, rgba(249,115,22,0.22), transparent 45%)`,
          color: "#fafafa",
          fontFamily: "Geist",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
            <rect width="24" height="24" rx="6" fill={siteConfig.accentColor} />
            <path
              d="M6.5 9.5v-3h3M14.5 6.5h3v3M17.5 14.5v3h-3M9.5 17.5h-3v-3"
              stroke={ZINC_950}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="12" r="2" fill={ZINC_950} />
          </svg>
          <span style={{ fontSize: 32, fontWeight: 600, letterSpacing: -0.5 }}>{siteConfig.name}</span>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 48 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: score ? 780 : 1000 }}>
            <span style={{ fontSize: 24, fontWeight: 500, color: siteConfig.accentColor }}>{eyebrow}</span>
            <span style={{ fontSize: 64, fontWeight: 600, letterSpacing: -2, lineHeight: 1.05 }}>{title}</span>
            {description ? (
              <span style={{ fontSize: 28, color: ZINC_400, lineHeight: 1.35 }}>{description}</span>
            ) : null}
          </div>
          {score ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
                padding: "28px 36px",
                border: `1px solid ${ZINC_800}`,
                borderRadius: 20,
              }}
            >
              <span style={{ fontFamily: "Geist Mono", fontSize: 96, color: scoreColor(score.value) }}>
                {score.value}
              </span>
              <span style={{ fontSize: 22, color: ZINC_400 }}>{score.label}</span>
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: ZINC_400 }}>
          <span>{siteConfig.tagline}</span>
          <span>{host}</span>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: fonts.map(({ name, data, weight, style }) => ({ name, data, weight, style })) },
  );
}
