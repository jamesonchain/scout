import "server-only";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { BRAND_ORANGE, HAT, S_PATH, S_VIEWBOX } from "@/components/brand/logo";
import { siteDomain } from "@/config/site";
import { christmasActive, seasonalSetting } from "@/lib/season";
import { opportunityTone } from "@/lib/score";
import { loadGeistFonts } from "@/server/images/fonts";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const ZINC_950 = "#09090b";
const ZINC_50 = "#fafafa";
const ZINC_200 = "#e4e4e7";
const ZINC_400 = "#a1a1aa";
const ZINC_800 = "#27272a";
const CHRISTMAS_RED = "#EF4444";
/** Readable red for text on near-black. */
const CHRISTMAS_RED_TEXT = "#F87171";

/**
 * Whether share cards wear the Christmas look. Cached for an hour, so the
 * prerendered images refresh on their own when the season starts and ends.
 */
async function christmasCards(): Promise<boolean> {
  "use cache";
  cacheLife("hours");
  return christmasActive(seasonalSetting(), new Date());
}

/** Snowflakes for the Christmas card, at fixed spots so every render matches. */
const SNOW: readonly [x: number, y: number, r: number][] = [
  [64, 70, 3], [180, 160, 2], [120, 420, 2.5], [260, 540, 2], [330, 90, 2], [90, 560, 3], [420, 40, 2.5],
  [1130, 80, 3], [1010, 150, 2], [1080, 430, 2.5], [950, 560, 2], [870, 60, 2], [1150, 540, 3], [780, 30, 2.5],
  [40, 300, 2], [1170, 300, 2], [520, 600, 2], [700, 600, 2.5],
];

export type OgImageInput = {
  /** The page title or tagline, under the logo. */
  title: string;
  /** Optional score shown under the title, in Geist Mono. */
  score?: { value: number; label: string };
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
function OgLogo({ fontSize, festive = false }: { fontSize: number; festive?: boolean }) {
  const height = fontSize * 0.674;
  // One S unit in pixels; the hat is drawn in the S's units.
  const unit = height / 78;
  // The line is a full font size tall and the S sits on the baseline, so its top is this far down.
  const sTop = fontSize - height - fontSize * 0.133;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", color: ZINC_50, position: "relative" }}>
      {festive ? (
        // Satori clips SVG to its box, so the hat is its own SVG laid over the top of the S.
        <svg
          viewBox="13 -45 85 65"
          width={85 * unit}
          height={65 * unit}
          style={{ position: "absolute", left: -8 * unit, top: sTop - 54 * unit }}
        >
          <g transform={HAT.transform}>
            <path d={HAT.cap} fill={CHRISTMAS_RED} />
            <rect {...HAT.band} fill={ZINC_50} />
            <circle {...HAT.pompom} fill={ZINC_50} />
          </g>
        </svg>
      ) : null}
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
 * full logo, the page title and the domain in orange, all centered. In
 * the Christmas season the S wears a Santa hat, a little snow falls and a
 * "Merry Christmas" sits beside the domain.
 */
export async function ogImage({ title, score }: OgImageInput) {
  const [fonts, festive] = await Promise.all([loadGeistFonts(), christmasCards()]);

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
          position: "relative",
        }}
      >
        {festive
          ? SNOW.map(([x, y, r]) => (
              <div
                key={`${x}-${y}`}
                style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: 999, backgroundColor: ZINC_50, opacity: 0.55 }}
              />
            ))
          : null}
        <OgLogo fontSize={score ? 104 : 128} festive={festive} />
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
        {festive ? (
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 30, fontWeight: 600 }}>
            <span style={{ color: CHRISTMAS_RED_TEXT }}>Merry Christmas</span>
            <span style={{ color: ZINC_400 }}>·</span>
            <span style={{ color: BRAND_ORANGE }}>{siteDomain()}</span>
          </div>
        ) : (
          <span style={{ fontSize: 30, fontWeight: 600, color: BRAND_ORANGE }}>{siteDomain()}</span>
        )}
      </div>
    ),
    { ...OG_SIZE, fonts: fonts.map(({ name, data, weight, style }) => ({ name, data, weight, style })) },
  );
}
