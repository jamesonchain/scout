"use client";

import { usePathname } from "next/navigation";
import { pageLabelFor } from "@/lib/navigation/page-labels";
import { PageTrail } from "./page-trail";

/**
 * Back navigation for the sub-pages of a section with its own tabs (Settings,
 * Admin). Shows nothing on the section's own page, which is top level.
 */
export function SectionTrail({ section }: { section: { href: string; label: string } }) {
  const pathname = usePathname();
  if (pathname === section.href) return null;
  const current = pageLabelFor(pathname) ?? section.label;
  return <PageTrail back={section} crumbs={[section, { label: current }]} />;
}
