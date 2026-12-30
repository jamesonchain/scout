import { AtSign, FileText, Globe, MapPin, MessageCircle, Navigation, Phone, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CONFIDENCE_LABELS } from "@/lib/contacts/confidence";
import type { FoundContact } from "@/lib/leads/contacts";
import { directionsUrl } from "@/lib/outreach/links";
import { toInternational } from "@/lib/outreach/phone";
import { cn } from "@/lib/utils";
import { ContactActions } from "./contact-actions";
import { CopyButton } from "./copy-button";

const icons = {
  phone: Phone,
  email: AtSign,
  whatsapp: MessageCircle,
  form: FileText,
  person: UserRound,
  address: MapPin,
  social: Globe,
  website: Globe,
};
const sources = { listing: "Listing", website: "Website", brand: "Brand profile" };
const confidenceDot = { high: "bg-success", medium: "bg-warning", low: "bg-danger" };

/** "https://acme.com/contact" → "acme.com/contact"; a listing name stays as it is. */
function shortSource(detail: string): string {
  try {
    const url = new URL(detail);
    return `${url.hostname.replace(/^www\./, "")}${url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "")}`;
  } catch {
    return detail;
  }
}

function text(contact: FoundContact): string {
  if (contact.type === "social") return contact.label ?? "Profile";
  if (contact.type === "form") return "Contact form";
  if (contact.type === "whatsapp") return `WhatsApp +${contact.value.replace(/\D/g, "")}`;
  return contact.value;
}

/**
 * Every way to reach the business, with where Scout found it and how sure
 * it is. Emails and phones carry actions that use the template chosen in
 * the outreach panel.
 */
export function ContactsPanel({
  contacts,
  countryCode = null,
  businessName = null,
}: {
  contacts: FoundContact[];
  countryCode?: string | null;
  /** For directions to the address: the name lands Maps on the business, not just the building. */
  businessName?: string | null;
}) {
  if (contacts.length === 0) {
    return <p className="text-sm text-muted-foreground">No contact details found yet. Scan the website to look for more.</p>;
  }
  return (
    <ul className="stagger-in flex flex-col gap-3">
      {contacts.map((contact) => {
        const Icon = icons[contact.type];
        const external = contact.type === "social" || contact.type === "form" || contact.type === "whatsapp";
        const meta = [
          contact.type === "person" ? contact.label : null,
          contact.emailKind === "role" ? "Shared inbox" : contact.emailKind === "named" ? "Named address" : null,
          contact.sourceDetail ? `${sources[contact.source]}: ${shortSource(contact.sourceDetail)}` : sources[contact.source],
          contact.type === "phone" && contact.whatsapp === "confirmed" && contact.whatsappFoundOn
            ? `WhatsApp found ${contact.whatsappFoundOn}`
            : contact.type === "phone" && contact.whatsapp === "possible"
              ? "WhatsApp may work, not confirmed"
              : null,
        ].filter(Boolean);
        return (
          <li key={`${contact.type}:${contact.value}`} className="flex items-start gap-3 text-sm">
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="flex min-w-0 flex-1 flex-col">
              {contact.href ? (
                <a
                  href={contact.href}
                  className="truncate hover:underline"
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <span className={cn(contact.type === "social" && "capitalize", contact.type === "phone" && "num")}>
                    {text(contact)}
                  </span>
                  {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
                </a>
              ) : (
                <span className="truncate">{text(contact)}</span>
              )}
              <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                {contact.confidence ? (
                  <span className="inline-flex items-center gap-1">
                    <span className={cn("size-1.5 rounded-full", confidenceDot[contact.confidence])} aria-hidden="true" />
                    {CONFIDENCE_LABELS[contact.confidence]}
                  </span>
                ) : null}
                <span className="truncate">{meta.join(" · ")}</span>
              </span>
              {contact.type === "email" ? (
                <div className="pt-2">
                  <ContactActions kind="email" value={contact.value} />
                </div>
              ) : contact.type === "phone" || contact.type === "whatsapp" ? (
                <div className="pt-2">
                  <ContactActions
                    kind={contact.type}
                    value={contact.value}
                    whatsapp={contact.type === "whatsapp" ? "confirmed" : (contact.whatsapp ?? "call_only")}
                    international={
                      contact.type === "whatsapp"
                        ? toInternational(`+${contact.value.replace(/\D/g, "")}`, null)
                        : toInternational(contact.value, countryCode)
                    }
                  />
                </div>
              ) : contact.type === "address" ? (
                <div className="pt-2">
                  <Button asChild size="xs" variant="outline">
                    <a href={directionsUrl({ name: businessName ?? "", address: contact.value })} target="_blank" rel="noopener noreferrer">
                      <Navigation aria-hidden="true" />
                      Get directions
                      <span className="sr-only"> (opens Google Maps in a new tab)</span>
                    </a>
                  </Button>
                </div>
              ) : null}
            </div>
            {contact.type === "address" ? <CopyButton value={contact.value} label={contact.type} /> : null}
          </li>
        );
      })}
    </ul>
  );
}
