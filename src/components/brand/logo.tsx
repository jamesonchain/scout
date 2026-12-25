import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** Scout orange. The S keeps it in both themes, as in the brand files. */
export const BRAND_ORANGE = "#F97316";

/** The S from brand/scout-mark-on-*.svg, in its 96 unit box. */
export const S_PATH =
  "M64 26C60 19 54 16 47 16C38 16 31 21 31 30C31 39 38 43 48 47C58 51 65 55 65 65C65 74 58 80 48 80C40 80 34 77 31 70";
/** The S's ink (stroke and dot) inside that box: x 21 to 72, y 9 to 87. */
export const S_VIEWBOX = "21 9 51 78";

/**
 * Geist Bold metrics, in em: the "t" is 0.662 tall, and round letters dip
 * 0.012 below the baseline. The S matches the "t" plus that overshoot, and
 * keeps Geist's S right side bearing (0.052) less the -0.05em tracking, so
 * it sits next to "cout" like a letter.
 */
const S_HEIGHT_EM = 0.662 + 0.012;
const S_WIDTH_EM = (S_HEIGHT_EM * 51) / 78;
const S_STYLE: CSSProperties = {
  height: `${S_HEIGHT_EM}em`,
  width: `${S_WIDTH_EM}em`,
  verticalAlign: "-0.012em",
};

const SIZES = { xs: 14, sm: 16, md: 20, lg: 28, xl: 40 } as const;
export type LogoSize = keyof typeof SIZES | number;

/** The surface the logo sits on. "auto" follows the light or dark theme. */
export type LogoTheme = "auto" | "light" | "dark";

const INK: Record<LogoTheme, { dot: string; text: string }> = {
  auto: { dot: "fill-foreground", text: "text-foreground" },
  light: { dot: "fill-[#09090B]", text: "text-[#09090B]" },
  dark: { dot: "fill-[#FAFAFA]", text: "text-[#FAFAFA]" },
};

/**
 * A Santa hat for the top of the S, in the S's own units: a red cap, a
 * white band and pom-pom, tipped to the right. It overflows the S's box
 * upward, so wearing it changes no layout.
 */
export const HAT = {
  // Tipped right, and half again as large as drawn, from the middle of its band, so it reads at header size.
  transform: "rotate(-12 47 8) translate(47 7) scale(1.5) translate(-47 -7)",
  cap: "M31 6 C34 -6 44 -16 56 -18 C62 -19 68 -16 72 -10 C66 -12 62 -10 61 -4 L62 6 Z",
  band: { x: 28, y: 2, width: 38, height: 10, rx: 5 },
  pompom: { cx: 72, cy: -9, r: 5.5 },
} as const;

const TRIM: Record<LogoTheme, string> = {
  // On light surfaces the white fur gets a crisp grey hairline, or it would vanish into the page.
  auto: "fill-white stroke-zinc-400 dark:fill-white dark:stroke-transparent",
  light: "fill-white stroke-zinc-400",
  dark: "fill-white stroke-transparent",
};

/** A true Christmas red; brighter on dark surfaces so it doesn't sink into them. */
const HAT_RED: Record<LogoTheme, string> = {
  auto: "fill-[#DC2626] dark:fill-[#EF4444]",
  light: "fill-[#DC2626]",
  dark: "fill-[#EF4444]",
};

function SantaHat({ theme }: { theme: LogoTheme }) {
  return (
    <g transform={HAT.transform} className="season-only">
      <path d={HAT.cap} className={HAT_RED[theme]} />
      {/* A screen pixel wide at any logo size. */}
      <rect {...HAT.band} strokeWidth="0.75" vectorEffect="non-scaling-stroke" className={TRIM[theme]} />
      <circle {...HAT.pompom} strokeWidth="0.75" vectorEffect="non-scaling-stroke" className={TRIM[theme]} />
    </g>
  );
}

function SMark({ theme, festive, style }: { theme: LogoTheme; festive: boolean; style?: CSSProperties }) {
  return (
    <svg
      viewBox={S_VIEWBOX}
      aria-hidden="true"
      focusable="false"
      className="inline-block shrink-0"
      style={{ ...S_STYLE, ...(festive ? { overflow: "visible" } : null), ...style }}
    >
      <path d={S_PATH} fill="none" stroke={BRAND_ORANGE} strokeWidth="14" strokeLinecap="round" />
      <circle cx="31" cy="70" r="10" className={INK[theme].dot} />
      {festive ? <SantaHat theme={theme} /> : null}
    </svg>
  );
}

/**
 * The Scout logo. "full" is the S mark followed by "cout" in Geist Bold;
 * the word is real text, and the whole logo is named "Scout" for screen
 * readers. "mark" is the S alone, the same size it has in the full logo.
 * `size` is the font size in pixels (or a preset). `festive` puts a Santa
 * hat on the S during the Christmas season; out of season it is hidden.
 */
export function Logo({
  variant = "full",
  size = "md",
  theme = "auto",
  festive = false,
  className,
}: {
  variant?: "full" | "mark";
  size?: LogoSize;
  theme?: LogoTheme;
  festive?: boolean;
  className?: string;
}) {
  const fontSize = typeof size === "number" ? size : SIZES[size];
  if (variant === "mark") {
    return (
      <span role="img" aria-label="Scout" className={cn("inline-flex shrink-0", className)} style={{ fontSize }}>
        <SMark theme={theme} festive={festive} style={{ verticalAlign: "top" }} />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label="Scout"
      className={cn(
        "inline-block shrink-0 font-sans leading-none font-bold tracking-[-0.05em] whitespace-nowrap",
        INK[theme].text,
        className,
      )}
      style={{ fontSize }}
    >
      {/*
        The S as real text too, so the logo reads, copies and is indexed as
        "Scout", and links around it pass label-in-name checks. It is drawn
        transparent and takes no space: Geist Bold's S is 0.681em wide.
      */}
      <span className="text-transparent" style={{ letterSpacing: "-0.681em" }}>
        S
      </span>
      <SMark theme={theme} festive={festive} style={{ marginRight: "0.002em" }} />
      cout
    </span>
  );
}
