import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { ratingLine } from "@/lib/mockups/design";
import { isPlaceholder, type MockupContent, type MockupFacts, type MockupKind } from "@/lib/mockups/types";

export type MockupPdfData = {
  kind: MockupKind;
  content: MockupContent;
  facts: MockupFacts;
  onPrimary: string;
  tint: string;
  photo: { data: Buffer; format: "png" | "jpg" } | null;
};

const s = StyleSheet.create({
  page: { fontFamily: "Geist", fontSize: 11, color: "#18181b", paddingBottom: 40 },
  nav: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 36, paddingVertical: 14, borderBottom: "1pt solid #e4e4e7" },
  brand: { fontSize: 13, fontWeight: 600 },
  hero: { paddingHorizontal: 36, paddingVertical: 28, flexDirection: "row", gap: 20 },
  heroText: { flex: 1, gap: 8 },
  eyebrow: { fontSize: 9, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.6 },
  h1: { fontSize: 26, fontWeight: 600, lineHeight: 1.15 },
  lead: { fontSize: 12, color: "#3f3f46", lineHeight: 1.4 },
  button: { alignSelf: "flex-start", borderRadius: 4, paddingHorizontal: 12, paddingVertical: 7, fontSize: 11, fontWeight: 500, marginTop: 6 },
  photo: { width: 200, height: 150, borderRadius: 8, objectFit: "cover" },
  placeholderBox: { width: 200, height: 150, borderRadius: 8, border: "1pt dashed #a1a1aa", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#71717a" },
  section: { paddingHorizontal: 36, paddingVertical: 16, gap: 8 },
  h2: { fontSize: 15, fontWeight: 600 },
  cards: { flexDirection: "row", gap: 10 },
  card: { flex: 1, border: "1pt solid #e4e4e7", borderRadius: 6, padding: 10, gap: 4 },
  cardTitle: { fontWeight: 500 },
  muted: { color: "#52525b" },
  placeholder: { color: "#71717a", fontStyle: "italic" },
  footer: { position: "absolute", bottom: 16, left: 36, right: 36, fontSize: 8, color: "#71717a" },
});

/** Text in [brackets] is a placeholder: grey and italic, so it reads as one in print too. */
type PdfStyle = (typeof s)[keyof typeof s];
const T = ({ text, style }: { text: string; style?: PdfStyle }) => (
  <Text style={[style ?? {}, isPlaceholder(text) ? s.placeholder : {}]}>{text}</Text>
);

/** The mockup as a printable page, following the same sections as the web page. */
export function MockupDocument({ kind, content, facts, onPrimary, tint, photo }: MockupPdfData) {
  const rating = ratingLine(facts);
  const button = [s.button, { backgroundColor: content.primary, color: onPrimary }];
  const blocks: Record<string, React.ReactNode> = {
    services: (
      <View style={s.section} wrap={false}>
        <Text style={s.h2}>{content.servicesTitle}</Text>
        <View style={s.cards}>
          {content.services.map((service, i) => (
            <View key={i} style={s.card}>
              <T text={service.title} style={s.cardTitle} />
              {service.description ? <T text={service.description} style={s.muted} /> : null}
            </View>
          ))}
        </View>
      </View>
    ),
    about: (
      <View style={[s.section, { backgroundColor: tint }]} wrap={false}>
        <Text style={s.h2}>About {facts.businessName}</Text>
        <T text={content.about || `[A few lines about ${facts.businessName}]`} style={s.muted} />
      </View>
    ),
    gallery: (
      <View style={s.section} wrap={false}>
        <Text style={s.h2}>Photos</Text>
        <T text={photo ? "[More of your photos]" : "[Your photos]"} />
      </View>
    ),
    reviews: (
      <View style={[s.section, { backgroundColor: tint }]} wrap={false}>
        <Text style={s.h2}>What customers say</Text>
        <T text={rating ?? "[Your rating and reviews from Google]"} />
        <T text="[A few of your real reviews, in your customers' words]" style={s.muted} />
      </View>
    ),
    hours: (
      <View style={s.section} wrap={false}>
        <Text style={s.h2}>Opening hours</Text>
        {facts.hours ? facts.hours.map((line) => <Text key={line}>{line}</Text>) : <T text="[Your opening hours]" />}
      </View>
    ),
    contact: (
      <View style={[s.section, { backgroundColor: tint }]} wrap={false}>
        <Text style={s.h2}>Find us</Text>
        <T text={facts.address ?? "[Your address]"} />
        <T text={facts.phone ?? "[Your phone number]"} />
      </View>
    ),
  };
  return (
    <Document title={`${facts.businessName} homepage mockup`} author={facts.senderName}>
      <Page size="A4" style={s.page}>
        <View style={s.nav}>
          <Text style={s.brand}>{facts.businessName}</Text>
          <Text style={[s.button, { marginTop: 0, backgroundColor: content.primary, color: onPrimary }]}>{content.ctaLabel}</Text>
        </View>
        <View style={[s.hero, { backgroundColor: tint }]}>
          <View style={s.heroText}>
            <Text style={[s.eyebrow, { color: content.primary }]}>{[facts.category, facts.city].filter(Boolean).join(" · ") || facts.businessName}</Text>
            <T text={content.headline} style={s.h1} />
            <T text={content.subheadline} style={s.lead} />
            <Text style={button}>{content.ctaLabel}</Text>
            {rating ? <Text style={s.muted}>{rating}</Text> : null}
          </View>
          {photo ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- React PDF images have no alt text
            <Image src={photo} style={s.photo} />
          ) : (
            <View style={s.placeholderBox}>
              <Text>[A photo of {facts.businessName}]</Text>
            </View>
          )}
        </View>
        {content.sections.filter((x) => x.enabled).map((x) => (
          <View key={x.key}>{blocks[x.key]}</View>
        ))}
        <Text style={s.footer} fixed>
          {kind === "example"
            ? `Example design for ${facts.businessName}. Text in [brackets] is filled in with your real details.`
            : `A quick mockup of a new homepage for ${facts.businessName}.`}{" "}
          Made by {facts.senderStudio ? `${facts.senderName}, ${facts.senderStudio}` : facts.senderName}.
        </Text>
      </Page>
    </Document>
  );
}
