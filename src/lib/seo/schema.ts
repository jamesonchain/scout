import { PLANS, type PlanDefinition } from "@/config/plans";
import { siteConfig } from "@/config/site";
import { absoluteUrl } from "./absolute-url";

/** A schema.org node as plain JSON. */
export type SchemaNode = Record<string, unknown>;

const ORGANIZATION_ID = () => `${absoluteUrl("/")}#organization`;

export function organizationSchema(): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID(),
    name: siteConfig.name,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icon.svg"),
  };
}

export function websiteSchema(): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: absoluteUrl("/"),
    publisher: { "@id": ORGANIZATION_ID() },
  };
}

const BILLING_DURATION: Record<PlanDefinition["interval"], string | null> = {
  one_time: null,
  monthly: "P1M",
  yearly: "P1Y",
};

/** One Offer per plan, priced from the same config the app and Polar use. */
export function planOffer(plan: PlanDefinition): SchemaNode {
  const price = (plan.priceCents / 100).toFixed(2);
  const duration = BILLING_DURATION[plan.interval];
  return {
    "@type": "Offer",
    name: plan.name,
    description: plan.description,
    price,
    priceCurrency: "USD",
    url: absoluteUrl("/pricing"),
    ...(duration
      ? {
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price,
            priceCurrency: "USD",
            billingDuration: duration,
          },
        }
      : {}),
  };
}

/** Scout as a web application with its real plans. No ratings: Scout has none to show yet. */
export function softwareApplicationSchema(): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: siteConfig.name,
    description: siteConfig.description,
    url: absoluteUrl("/"),
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    publisher: { "@id": ORGANIZATION_ID() },
    offers: PLANS.map(planOffer),
  };
}

export function faqSchema(items: readonly { question: string; answer: string }[]): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

export function breadcrumbSchema(items: readonly { name: string; path: string }[]): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function articleSchema(post: {
  title: string;
  description: string;
  path: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
}): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    url: absoluteUrl(post.path),
    mainEntityOfPage: absoluteUrl(post.path),
    image: absoluteUrl(`${post.path}/opengraph-image`),
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    author: { "@type": "Organization", name: post.author, url: absoluteUrl("/") },
    publisher: { "@id": ORGANIZATION_ID() },
  };
}
