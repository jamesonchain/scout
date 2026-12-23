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

function SMark({ theme, style }: { theme: LogoTheme; style?: CSSProperties }) {
  return (
    <svg
      viewBox={S_VIEWBOX}
      aria-hidden="true"
      focusable="false"
      className="inline-block shrink-0"
      style={{ ...S_STYLE, ...style }}
    >
      <path d={S_PATH} fill="none" stroke={BRAND_ORANGE} strokeWidth="14" strokeLinecap="round" />
      <circle cx="31" cy="70" r="10" className={INK[theme].dot} />
    </svg>
  );
}

/**
 * The Scout logo. "full" is the S mark followed by "cout" in Geist Bold;
 * the word is real text, and the whole logo is named "Scout" for screen
 * readers. "mark" is the S alone, the same size it has in the full logo.
 * `size` is the font size in pixels (or a preset).
 */
export function Logo({
  variant = "full",
  size = "md",
  theme = "auto",
  className,
}: {
  variant?: "full" | "mark";
  size?: LogoSize;
  theme?: LogoTheme;
  className?: string;
}) {
  const fontSize = typeof size === "number" ? size : SIZES[size];
  if (variant === "mark") {
    return (
      <span role="img" aria-label="Scout" className={cn("inline-flex shrink-0", className)} style={{ fontSize }}>
        <SMark theme={theme} style={{ verticalAlign: "top" }} />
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
      <SMark theme={theme} style={{ marginRight: "0.002em" }} />
      cout
    </span>
  );
}
