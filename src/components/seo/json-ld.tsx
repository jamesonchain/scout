import type { SchemaNode } from "@/lib/seo/schema";

/** Escapes "<" so content can never close the script tag early. */
export function serializeJsonLd(data: SchemaNode | SchemaNode[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Renders schema.org markup for search engines. */
export function JsonLd({ data }: { data: SchemaNode | SchemaNode[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
