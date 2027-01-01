"use client";

import Link from "next/link";
import { useState } from "react";
import { routes } from "@/config/routes";
import { track } from "@/lib/analytics";

const HIDDEN_UNTIL = "scout:low-credits-hidden-until";

export function LowCreditsBanner({ balance }: { balance: number }) {
  const [visible, setVisible] = useState(() => typeof window === "undefined" || Number(window.localStorage.getItem(HIDDEN_UNTIL) ?? 0) <= Date.now());
  if (balance > 2 || !visible) return null;
  return (
    <div role="status" className="flex min-h-10 items-center justify-between gap-3 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm">
      <span>You have <span className="num font-medium">{Math.max(0, balance)}</span> credits left. <Link href={routes.settingsBilling} onClick={() => track("upgrade_clicked", { source: "low_banner" })} className="font-medium underline underline-offset-4">Get more leads.</Link></span>
      <button type="button" aria-label="Dismiss low credits warning" className="shrink-0 text-muted-foreground hover:text-foreground" onClick={() => { window.localStorage.setItem(HIDDEN_UNTIL, String(Date.now() + 24 * 60 * 60 * 1000)); setVisible(false); }}>Dismiss</button>
    </div>
  );
}
