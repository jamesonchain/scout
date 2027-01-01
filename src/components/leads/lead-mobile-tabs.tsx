"use client";

import { useEffect, useState, type ReactNode } from "react";

const TABS = ["score", "issues", "redesign", "contact", "pitch"] as const;
type LeadTab = (typeof TABS)[number];

const LABELS: Record<LeadTab, string> = {
  score: "Score",
  issues: "Issues",
  redesign: "Redesign",
  contact: "Contact",
  pitch: "Pitch",
};

export function LeadMobileTabs({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTab] = useState<LeadTab>("score");

  useEffect(() => {
    const selectContact = () => setActiveTab("contact");
    window.addEventListener("scout:lead-detail-contact", selectContact);
    return () => window.removeEventListener("scout:lead-detail-contact", selectContact);
  }, []);

  return (
    <div data-mobile-detail-tabs="" data-active-tab={activeTab}>
      <div role="group" aria-label="Lead sections" className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 grid grid-cols-5 gap-1 border-b bg-background/95 py-2 backdrop-blur md:hidden">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className="min-h-12 rounded-lg px-1 text-xs font-medium text-muted-foreground aria-pressed:bg-brand-subtle aria-pressed:text-brand-text dark:aria-pressed:text-brand"
          >
            {LABELS[tab]}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}