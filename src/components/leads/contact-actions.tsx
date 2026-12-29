"use client";

import { Check, Copy, Mail, MessageCircle, Phone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useTemplateDrafts } from "@/components/outreach/template-drafts";
import { Button } from "@/components/ui/button";
import { telUrl, whatsappUrl } from "@/lib/outreach/links";
import { buildMailto } from "@/lib/outreach/mailto";
import { smsText } from "@/lib/outreach/sms-opt-out";

/**
 * Ways to use one email address or phone number, filled with the template
 * chosen in the outreach panel. Without usable templates (a locked lead,
 * or one on the do not contact list) the links open empty and nothing is
 * logged.
 */
export function ContactActions(
  props: { kind: "email"; value: string } | { kind: "phone" | "whatsapp"; value: string; international: string | null },
) {
  const drafts = useTemplateDrafts();
  const [copied, setCopied] = useState<"address" | "sms" | null>(null);
  const sendable = drafts?.sendable ?? false;

  async function copy(which: "address" | "sms", text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 1_500);
      return true;
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.");
      return false;
    }
  }

  if (props.kind === "email") {
    const id = drafts?.selected.email;
    const draft = sendable && id ? drafts!.draft(id) : null;
    return (
      <div className="flex flex-wrap gap-1.5">
        <Button asChild size="xs" variant="outline">
          <a
            href={buildMailto({ to: props.value, subject: draft?.subject ?? "", body: draft?.body ?? "" })}
            onClick={() => (draft && id ? drafts!.logUse(id, "email_open") : undefined)}
          >
            <Mail aria-hidden="true" />
            Open in email app
            <span className="sr-only">{draft ? ` with the “${draft.template.name}” template` : ""}</span>
          </a>
        </Button>
        <Button size="xs" variant="ghost" onClick={() => void copy("address", props.value)}>
          {copied === "address" ? <Check className="pop-in text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied === "address" ? "Copied" : "Copy email"}
        </Button>
      </div>
    );
  }

  const id = drafts?.selected.message;
  const draft = sendable && id ? drafts!.draft(id) : null;
  const number = props.international;
  return (
    <div className="flex flex-wrap gap-1.5">
      {props.kind === "phone" ? (
        <Button asChild size="xs" variant="outline">
          <a href={telUrl(number ?? props.value)}>
            <Phone aria-hidden="true" />
            Call
          </a>
        </Button>
      ) : null}
      {number ? (
        <Button asChild size="xs" variant="outline">
          <a
            href={whatsappUrl(number, draft?.body ?? "")}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => (draft && id ? drafts!.logUse(id, "whatsapp") : undefined)}
          >
            <MessageCircle aria-hidden="true" />
            Open in WhatsApp
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </Button>
      ) : null}
      {draft && id ? (
        <Button
          size="xs"
          variant="ghost"
          onClick={async () => {
            if (await copy("sms", smsText(draft.body, drafts!.countryCode))) drafts!.logUse(id, "sms_copy");
          }}
        >
          {copied === "sms" ? <Check className="pop-in text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied === "sms" ? "Copied" : "Copy SMS text"}
        </Button>
      ) : (
        <Button size="xs" variant="ghost" onClick={() => void copy("address", props.value)}>
          {copied === "address" ? <Check className="pop-in text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied === "address" ? "Copied" : "Copy number"}
        </Button>
      )}
    </div>
  );
}
