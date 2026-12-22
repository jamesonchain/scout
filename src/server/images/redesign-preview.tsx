import type { CSSProperties } from "react";
import type { RedesignCopy } from "@/lib/reports/redesign-copy";
import type { ResolvedTheme } from "@/lib/reports/theme";

/** Same size as the desktop screenshot, so before and after line up. */
export const REDESIGN_WIDTH = 1440;
export const REDESIGN_HEIGHT = 900;

export type RedesignPreviewProps = {
  businessName: string;
  copy: RedesignCopy;
  theme: ResolvedTheme;
  /** Logo as a data URL, already downloaded. */
  logo: { src: string; width: number; height: number } | null;
  phone: string | null;
  /** Font family for headings: the brand font when loaded, else Geist. */
  headingFont: string;
};

const ZINC_900 = "#18181b";
const ZINC_600 = "#52525b";
const ZINC_500 = "#71717a";
const ZINC_200 = "#e4e4e7";

const row: CSSProperties = { display: "flex", flexDirection: "row", alignItems: "center" };
const col: CSSProperties = { display: "flex", flexDirection: "column" };

function Logo({ businessName, logo, theme, headingFont }: RedesignPreviewProps) {
  if (logo) {
    const height = 44;
    const width = Math.min(220, Math.round((logo.width / logo.height) * height));
    // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
    return <img src={logo.src} width={width} height={height} style={{ objectFit: "contain" }} alt="" />;
  }
  return (
    <div style={{ ...row, gap: 12 }}>
      <div
        style={{
          ...row,
          justifyContent: "center",
          width: 40,
          height: 40,
          borderRadius: 10,
          background: theme.primary,
          color: theme.onPrimary,
          fontSize: 20,
          fontWeight: 700,
          fontFamily: headingFont,
        }}
      >
        {businessName.trim().charAt(0).toUpperCase()}
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, color: ZINC_900, fontFamily: headingFont, letterSpacing: -0.4 }}>
        {businessName}
      </div>
    </div>
  );
}

function QuoteCard({ theme, copy }: RedesignPreviewProps) {
  const field = (label: string, width: string) => (
    <div style={{ ...col, gap: 8 }}>
      <div style={{ fontSize: 14, fontWeight: 500, color: ZINC_600 }}>{label}</div>
      <div style={{ ...row, height: 44, borderRadius: 8, border: `1px solid ${ZINC_200}`, background: "#ffffff", paddingLeft: 14 }}>
        <div style={{ width, height: 8, borderRadius: 4, background: "#f4f4f5" }} />
      </div>
    </div>
  );
  return (
    <div
      style={{
        ...col,
        width: 380,
        padding: 30,
        gap: 16,
        borderRadius: 18,
        background: "#ffffff",
        boxShadow: "0 24px 60px rgba(24,24,27,0.18)",
      }}
    >
      <div style={{ fontSize: 22, fontWeight: 600, color: ZINC_900, letterSpacing: -0.3 }}>Request a free quote</div>
      <div style={{ fontSize: 15, color: ZINC_500, marginTop: -8 }}>We reply within one business day.</div>
      {field("Name", "45%")}
      {field("Phone or email", "60%")}
      <div
        style={{
          ...row,
          justifyContent: "center",
          height: 48,
          borderRadius: 8,
          background: theme.primary,
          color: theme.onPrimary,
          fontSize: 16,
          fontWeight: 600,
        }}
      >
        {copy.ctaLabel}
      </div>
    </div>
  );
}

/** A modern homepage hero and services section, drawn by Satori. */
export function RedesignPreview(props: RedesignPreviewProps) {
  const { copy, theme, phone, headingFont } = props;
  return (
    <div
      style={{
        ...col,
        width: REDESIGN_WIDTH,
        height: REDESIGN_HEIGHT,
        background: "#ffffff",
        fontFamily: "Geist",
        color: ZINC_900,
      }}
    >
      {/* Header */}
      <div style={{ ...row, justifyContent: "space-between", height: 84, padding: "0 72px", borderBottom: `1px solid ${ZINC_200}` }}>
        <Logo {...props} />
        <div style={{ ...row, gap: 36, fontSize: 16, fontWeight: 500, color: ZINC_600 }}>
          <div>Services</div>
          <div>About</div>
          <div>Reviews</div>
          <div>Contact</div>
        </div>
        <div style={{ ...row, gap: 20 }}>
          {phone ? <div style={{ fontSize: 16, fontWeight: 600, color: ZINC_900 }}>{phone}</div> : null}
          <div
            style={{
              ...row,
              height: 42,
              padding: "0 18px",
              borderRadius: 8,
              background: theme.primary,
              color: theme.onPrimary,
              fontSize: 15,
              fontWeight: 600,
            }}
          >
            {copy.ctaLabel}
          </div>
        </div>
      </div>

      {/* Hero */}
      <div style={{ ...row, alignItems: "stretch", height: 486, background: theme.tint }}>
        <div style={{ ...col, justifyContent: "center", width: 800, padding: "0 56px 0 72px", gap: 24 }}>
          {copy.trustLine ? (
            <div style={{ ...row }}>
              <div
                style={{
                  ...row,
                  gap: 8,
                  padding: "6px 14px",
                  borderRadius: 999,
                  border: `1px solid ${theme.border}`,
                  background: "#ffffff",
                  fontSize: 15,
                  fontWeight: 500,
                  color: theme.primary,
                }}
              >
                <div style={{ width: 8, height: 8, borderRadius: 4, background: theme.primary }} />
                {copy.trustLine}
              </div>
            </div>
          ) : null}
          <div
            style={{
              fontFamily: headingFont,
              fontSize: copy.headline.length > 48 ? 54 : 62,
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: -1.6,
              color: ZINC_900,
            }}
          >
            {copy.headline}
          </div>
          <div style={{ fontSize: 21, lineHeight: 1.5, color: ZINC_600, maxWidth: 640 }}>{copy.subheadline}</div>
          <div style={{ ...row, gap: 14, marginTop: 8 }}>
            <div
              style={{
                ...row,
                height: 54,
                padding: "0 26px",
                borderRadius: 10,
                background: theme.primary,
                color: theme.onPrimary,
                fontSize: 18,
                fontWeight: 600,
              }}
            >
              {copy.ctaLabel}
            </div>
            <div
              style={{
                ...row,
                height: 54,
                padding: "0 26px",
                borderRadius: 10,
                border: `1px solid ${theme.border}`,
                background: "#ffffff",
                color: ZINC_900,
                fontSize: 18,
                fontWeight: 600,
              }}
            >
              {phone ? `Call ${phone}` : "See our services"}
            </div>
          </div>
        </div>
        <div
          style={{
            ...row,
            flex: 1,
            justifyContent: "center",
            backgroundImage: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.primary}cc 100%)`,
          }}
        >
          <QuoteCard {...props} />
        </div>
      </div>

      {/* Services */}
      <div style={{ ...col, flex: 1, padding: "40px 72px 0 72px", gap: 24 }}>
        <div style={{ ...row, justifyContent: "space-between" }}>
          <div style={{ fontFamily: headingFont, fontSize: 30, fontWeight: 700, letterSpacing: -0.6 }}>What we do</div>
          <div style={{ fontSize: 16, fontWeight: 600, color: theme.primary }}>All services →</div>
        </div>
        <div style={{ ...row, alignItems: "stretch", gap: 24 }}>
          {copy.services.map((service, index) => (
            <div
              key={service.title}
              style={{ ...col, flex: 1, gap: 12, padding: 26, borderRadius: 14, border: `1px solid ${ZINC_200}` }}
            >
              <div
                style={{
                  ...row,
                  justifyContent: "center",
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: theme.tint,
                  color: theme.primary,
                  fontFamily: "Geist Mono",
                  fontSize: 16,
                  fontWeight: 500,
                }}
              >
                {`0${index + 1}`}
              </div>
              <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: -0.3 }}>{service.title}</div>
              <div style={{ fontSize: 16, lineHeight: 1.5, color: ZINC_600 }}>{service.description}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
