"use client";

import { Copy, MessageCircle, Phone } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { SendYourselfNote } from "@/components/outreach/send-yourself-note";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MESSAGE_LIMITS } from "@/config/outreach";
import { cn } from "@/lib/utils";
import { telUrl, whatsappUrl } from "@/lib/outreach/links";

type Props = {
  label: string;
  hint?: string;
  text: string;
  /** The business's number in international form, or null when Scout could not place it. */
  phone: string | null;
  /** The number the business publishes on WhatsApp; WhatsApp is offered only for it. */
  whatsapp?: string | null;
  /** Called when the user opens WhatsApp or starts a call: the lead was contacted. */
  onContact?: () => void;
};

/**
 * One WhatsApp or SMS message the user can edit before sending, with Open
 * in WhatsApp (the message typed in), Copy SMS text and Call. Nothing is
 * sent until the user presses send in WhatsApp or their messages app.
 */
export function MessageCard({ label, hint, text, phone, whatsapp = null, onContact }: Props) {
  const [value, setValue] = useState(text);
  const fieldId = useId();
  const over = value.length > MESSAGE_LIMITS.message;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("SMS text copied. Paste it into your messages app.");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it yourself.");
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-lg border p-4">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={fieldId} className="text-sm font-medium">
          {label}
        </label>
        {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
      </div>
      <Textarea id={fieldId} value={value} onChange={(e) => setValue(e.target.value)} rows={5} className="resize-y text-sm" />
      <p className={cn("num text-right text-xs", over ? "text-destructive" : "text-muted-foreground")} aria-live="polite">
        {value.length} / {MESSAGE_LIMITS.message}
        {over ? " · long for one text message" : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        {whatsapp ? (
          <Button asChild size="sm">
            <a href={whatsappUrl(whatsapp, value)} target="_blank" rel="noopener noreferrer" onClick={onContact}>
              <MessageCircle aria-hidden="true" />
              Open in WhatsApp
              <span className="sr-only"> (opens in a new tab with the message typed in)</span>
            </a>
          </Button>
        ) : null}
        <Button size="sm" variant="outline" onClick={copy}>
          <Copy aria-hidden="true" />
          Copy SMS text
        </Button>
        {phone ? (
          <Button asChild size="sm" variant="outline">
            <a href={telUrl(phone)} onClick={onContact}>
              <Phone aria-hidden="true" />
              Call
            </a>
          </Button>
        ) : null}
      </div>
      <SendYourselfNote />
    </div>
  );
}
