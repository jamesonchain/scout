import { telUrl } from "@/lib/outreach/links";
import type { LeadRow } from "./types";

export type CardBadge = { label: string; tone: "success" | "muted" };

/**
 * The one status a phone card shows next to the name, most telling first:
 * a chain branch or an off niche listing (both usually skipped), then
 * whether Scout found a way to reach the business. Nothing while the
 * contact search hasn't run.
 */
export function leadCardBadge(row: Pick<LeadRow, "chain" | "offNiche" | "reachStatus">): CardBadge | null {
  if (row.chain) return { label: "Chain", tone: "muted" };
  if (row.offNiche) return { label: "Off niche", tone: "muted" };
  if (row.reachStatus === "reachable") return { label: "Contact found", tone: "success" };
  if (row.reachStatus === "none") return { label: "No contact", tone: "muted" };
  return null;
}

export type CardAction = { kind: "call" | "whatsapp" | "email"; label: string; href: string; external: boolean };

/** Up to three ways to reach the business straight from the card: Call, WhatsApp and Email, in that order. */
export function leadCardActions(row: Pick<LeadRow, "direct">): CardAction[] {
  const { call, whatsapp, email } = row.direct;
  const actions: CardAction[] = [];
  if (call) actions.push({ kind: "call", label: "Call", href: telUrl(call), external: false });
  if (whatsapp) actions.push({ kind: "whatsapp", label: "WhatsApp", href: `https://wa.me/${whatsapp.replace(/\D/g, "")}`, external: true });
  if (email) actions.push({ kind: "email", label: "Email", href: `mailto:${email}`, external: false });
  return actions;
}
