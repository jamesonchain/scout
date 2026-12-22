import { Document, Image, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { SEVERITY_LABELS } from "@/config/score-categories";
import type { IssueSeverity } from "@/db/schema";
import { qualityTone, type ScoreTone } from "@/lib/score";

type PdfImage = { data: Buffer; format: "png" | "jpg" };

export type ReportPdfData = {
  title: string;
  businessName: string;
  hostname: string | null;
  auditedOn: string;
  health: number | null;
  categories: { label: string; value: number }[];
  issues: { id: string; severity: IssueSeverity; category: string; title: string; description: string; fix: string }[];
  issueCount: number;
  theme: { primary: string; onPrimary: string; tint: string };
  logo: PdfImage | null;
  desktop: PdfImage | null;
  redesign: PdfImage | null;
  cta: { name: string | null; bookingUrl: string | null };
  footer: { whiteLabel: boolean; watermark: boolean; agencyName: string };
  reportUrl: string;
};

const ZINC_900 = "#18181b";
const ZINC_600 = "#52525b";
const ZINC_500 = "#71717a";
const ZINC_200 = "#e4e4e7";
const ZINC_100 = "#f4f4f5";

const TONES: Record<ScoreTone, string> = { good: "#16a34a", fair: "#d97706", poor: "#dc2626" };
const SEVERITY_COLORS: Record<IssueSeverity, { bg: string; fg: string }> = {
  critical: { bg: "#dc2626", fg: "#ffffff" },
  high: { bg: "#fee2e2", fg: "#b91c1c" },
  medium: { bg: "#fef3c7", fg: "#b45309" },
  low: { bg: ZINC_100, fg: ZINC_600 },
};

const s = StyleSheet.create({
  // Ligatures off: with them, "fi" and "tt" copy out of the PDF as missing letters.
  page: {
    paddingTop: 48,
    paddingBottom: 64,
    paddingHorizontal: 48,
    fontFamily: "Geist",
    fontSize: 10,
    color: ZINC_900,
    lineHeight: 1.45,
    fontFeatureSettings: { liga: false, clig: false },
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingBottom: 12, marginBottom: 24, borderBottomWidth: 1.5 },
  brand: { fontSize: 12, fontWeight: 600 },
  muted: { color: ZINC_500 },
  label: { fontSize: 8, fontWeight: 600, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 4 },
  h1: { fontSize: 24, fontWeight: 600, letterSpacing: -0.4, lineHeight: 1.2, marginBottom: 8 },
  h2: { fontSize: 15, fontWeight: 600, letterSpacing: -0.2, marginBottom: 12 },
  card: { borderWidth: 1, borderColor: ZINC_200, borderRadius: 8, padding: 16 },
  num: { fontFamily: "Geist Mono", fontWeight: 500 },
  footer: { position: "absolute", bottom: 28, left: 48, right: 48, fontSize: 8, color: ZINC_500 },
});

function Header({ data }: { data: ReportPdfData }) {
  return (
    <View style={[s.header, { borderBottomColor: data.theme.primary }]} fixed>
      {data.logo ? (
        // eslint-disable-next-line jsx-a11y/alt-text -- React PDF Image has no alt
        <Image src={data.logo} style={{ height: 22, maxWidth: 140, objectFit: "contain" }} />
      ) : (
        <Text style={s.brand}>{data.businessName}</Text>
      )}
      <Text style={s.muted}>Website audit · {data.auditedOn}</Text>
    </View>
  );
}

function Footer({ data }: { data: ReportPdfData }) {
  const credit = data.footer.whiteLabel
    ? `Prepared by ${data.footer.agencyName}`
    : data.footer.watermark
      ? `Prepared by ${data.footer.agencyName} · Made with Scout`
      : `Prepared by ${data.footer.agencyName} · Audit by Scout`;
  return (
    <Text style={s.footer} fixed>
      {credit}
    </Text>
  );
}

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 7 }}>
      <Text style={{ width: 80, color: ZINC_600 }}>{label}</Text>
      <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: ZINC_100 }}>
        <View style={{ width: `${value}%`, height: 5, borderRadius: 3, backgroundColor: TONES[qualityTone(value)] }} />
      </View>
      <Text style={[s.num, { width: 28, textAlign: "right", fontSize: 9 }]}>{value}</Text>
    </View>
  );
}

/** The audit report as a printable PDF: score, today's site, top issues, redesign and next step. */
export function ReportDocument({ data }: { data: ReportPdfData }) {
  const urgent = data.issues.filter((i) => i.severity === "critical" || i.severity === "high").length;
  const firstName = data.cta.name?.split(" ")[0];
  return (
    <Document title={data.title} author={data.footer.agencyName} subject={`Website audit for ${data.businessName}`} creator="Scout" producer="Scout">
      <Page size="LETTER" style={s.page}>
        <Header data={data} />
        <Text style={[s.label, { color: data.theme.primary }]}>Website audit</Text>
        <Text style={s.h1}>{data.businessName}</Text>
        {data.hostname ? <Text style={[s.muted, { marginBottom: 12 }]}>{data.hostname}</Text> : null}
        <Text style={{ fontSize: 11, color: ZINC_600, marginBottom: 24 }}>
          We checked speed, mobile layout, search basics, contact options and more.{" "}
          {data.issueCount === 0
            ? "The site passed every check."
            : `We found ${data.issueCount} ${data.issueCount === 1 ? "issue" : "issues"}${urgent > 0 ? `, and ${urgent} of the most important ones are costing visitors today` : ""}.`}
        </Text>

        {data.health !== null ? (
          <View style={[s.card, { flexDirection: "row", gap: 24, marginBottom: 24 }]}>
            <View style={{ width: 110, alignItems: "center", justifyContent: "center" }}>
              <Text style={[s.num, { fontSize: 40, lineHeight: 1, marginBottom: 6, color: TONES[qualityTone(data.health)] }]}>
                {data.health}
              </Text>
              <Text style={[s.muted, { textAlign: "center" }]}>Website health / 100</Text>
            </View>
            <View style={{ flex: 1, justifyContent: "center" }}>
              {data.categories.map((c) => (
                <Bar key={c.label} label={c.label} value={c.value} />
              ))}
            </View>
          </View>
        ) : null}

        {data.desktop ? (
          <View wrap={false}>
            <Text style={[s.label, { color: data.theme.primary }]}>Today</Text>
            <Text style={s.h2}>How the site looks right now</Text>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- React PDF Image has no alt */}
            <Image src={data.desktop} style={{ width: "100%", borderRadius: 6, borderWidth: 1, borderColor: ZINC_200 }} />
          </View>
        ) : null}
        <Footer data={data} />
      </Page>

      {data.issues.length > 0 ? (
        <Page size="LETTER" style={s.page}>
          <Header data={data} />
          <Text style={[s.label, { color: data.theme.primary }]}>Findings</Text>
          <Text style={s.h2}>What to fix first</Text>
          {data.issues.map((issue, index) => (
            <View key={issue.id} style={[s.card, { marginBottom: 10 }]} wrap={false}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <Text style={[s.num, s.muted, { fontSize: 9 }]}>{String(index + 1).padStart(2, "0")}</Text>
                <Text
                  style={{
                    fontSize: 7.5,
                    fontWeight: 600,
                    paddingHorizontal: 4,
                    paddingVertical: 1.5,
                    borderRadius: 3,
                    backgroundColor: SEVERITY_COLORS[issue.severity].bg,
                    color: SEVERITY_COLORS[issue.severity].fg,
                  }}
                >
                  {SEVERITY_LABELS[issue.severity]}
                </Text>
                <Text style={[s.muted, { fontSize: 8.5 }]}>{issue.category}</Text>
              </View>
              <Text style={{ fontSize: 11, fontWeight: 600, marginBottom: 3 }}>{issue.title}</Text>
              <Text style={{ color: ZINC_600, marginBottom: 6 }}>{issue.description}</Text>
              <View style={{ borderLeftWidth: 2, borderLeftColor: data.theme.primary, paddingLeft: 8 }}>
                <Text>
                  <Text style={{ fontWeight: 600 }}>How to fix it: </Text>
                  {issue.fix}
                </Text>
              </View>
            </View>
          ))}
          {data.issueCount > data.issues.length ? (
            <Text style={s.muted}>
              Plus {data.issueCount - data.issues.length} smaller issues, covered in the full review.
            </Text>
          ) : null}
          <Footer data={data} />
        </Page>
      ) : null}

      <Page size="LETTER" style={s.page}>
        <Header data={data} />
        {data.redesign ? (
          <View wrap={false} style={{ marginBottom: 28 }}>
            <Text style={[s.label, { color: data.theme.primary }]}>Redesign</Text>
            <Text style={s.h2}>What the homepage could look like</Text>
            <Text style={{ color: ZINC_600, marginBottom: 12 }}>
              A first look at a faster, clearer homepage in your own colors, built around the services you already offer.
            </Text>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- React PDF Image has no alt */}
            <Image src={data.redesign} style={{ width: "100%", borderRadius: 6, borderWidth: 1, borderColor: ZINC_200 }} />
          </View>
        ) : null}
        <View style={[s.card, { backgroundColor: data.theme.tint, borderColor: data.theme.tint, padding: 20 }]} wrap={false}>
          <Text style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Want these fixed for {data.businessName}?</Text>
          <Text style={{ color: ZINC_600, marginBottom: 12 }}>
            {data.cta.name ?? "The person who sent you this report"} prepared this audit and can walk you through every fix in a short call.
          </Text>
          <View style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
            {data.cta.bookingUrl ? (
              <Link
                src={data.cta.bookingUrl}
                style={{
                  backgroundColor: data.theme.primary,
                  color: data.theme.onPrimary,
                  paddingVertical: 7,
                  paddingHorizontal: 12,
                  borderRadius: 5,
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                {firstName ? `Book a call with ${firstName}` : "Book a call"}
              </Link>
            ) : null}
            <Link src={data.reportUrl} style={{ color: ZINC_600 }}>
              View the interactive report
            </Link>
          </View>
        </View>
        <Footer data={data} />
      </Page>
    </Document>
  );
}
