import { ChevronDown } from "lucide-react";
import { JsonLd } from "@/components/seo/json-ld";
import type { FaqItem } from "@/content/pricing-faq";
import { faqSchema } from "@/lib/seo/schema";

/**
 * Questions and answers as native disclosures: keyboard and screen reader
 * friendly with no JavaScript. Adds FAQPage markup for search engines.
 */
export function FaqList({ items, schema = true }: { items: readonly FaqItem[]; schema?: boolean }) {
  return (
    <>
      <div className="divide-y rounded-[10px] border">
        {items.map((item) => (
          <details key={item.question} className="faq-item group px-5 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 rounded-sm">
              {item.question}
              <ChevronDown
                className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </summary>
            <div className="faq-answer">
              <p className="pb-5 text-muted-foreground text-pretty">{item.answer}</p>
            </div>
          </details>
        ))}
      </div>
      {schema ? <JsonLd data={faqSchema(items)} /> : null}
    </>
  );
}
