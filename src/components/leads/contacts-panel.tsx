import { AtSign, Globe, MapPin, Phone } from "lucide-react";
import type { FoundContact } from "@/lib/leads/contacts";
import { CopyButton } from "./copy-button";

const icons = { phone: Phone, email: AtSign, address: MapPin, social: Globe, website: Globe };
const sources = { listing: "Listing", website: "Website", brand: "Brand profile" };

/** Every way to reach the business, with where Scout found it. */
export function ContactsPanel({ contacts }: { contacts: FoundContact[] }) {
  if (contacts.length === 0) {
    return <p className="text-sm text-muted-foreground">No contact details found yet. Scan the website to look for more.</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {contacts.map((contact) => {
        const Icon = icons[contact.type];
        const text = contact.type === "social" ? (contact.label ?? "Profile") : contact.value;
        return (
          <li key={`${contact.type}:${contact.value}`} className="flex items-start gap-3 text-sm">
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="flex min-w-0 flex-1 flex-col">
              {contact.href ? (
                <a
                  href={contact.href}
                  className="truncate hover:underline"
                  {...(contact.type === "social" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <span className={contact.type === "social" ? "capitalize" : contact.type === "phone" ? "num" : undefined}>
                    {text}
                  </span>
                </a>
              ) : (
                <span className="truncate">{text}</span>
              )}
              <span className="text-xs text-muted-foreground">{sources[contact.source]}</span>
            </div>
            {contact.type !== "social" ? <CopyButton value={contact.value} label={contact.type} /> : null}
          </li>
        );
      })}
    </ul>
  );
}
