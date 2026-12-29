"use client";

import { Check, Copy, Mail } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { SendYourselfNote } from "@/components/outreach/send-yourself-note";
import { Button } from "@/components/ui/button";
import { gmailComposeUrl, outlookComposeUrl } from "@/lib/outreach/links";
import { buildMailto } from "@/lib/outreach/mailto";

type Props = {
  subject: string;
  body: string;
  /** The prospect's email address when Scout found one. */
  recipient: string | null;
  /** Names the email in button labels, e.g. "first email" or "follow up 1". */
  label: string;
  /** Called when the user opens the email in their mail app. */
  onOpenEmail?: () => void;
};

function CopyAction({ value, children, label }: { value: string; children: React.ReactNode; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1_500);
        } catch {
          toast.error("Your browser blocked the clipboard. Select the text and copy it instead.");
        }
      }}
    >
      {copied ? <Check className="pop-in text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied ? "Copied" : children}
    </Button>
  );
}

/**
 * Copy the subject, the email or the address, or open it in the user's own
 * mail app, Gmail or Outlook on the web.
 * Scout never sends email on the user's behalf.
 */
export function DraftActions({ subject, body, recipient, label, onOpenEmail }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <CopyAction value={subject} label={`Copy the ${label} subject`}>
          Subject
        </CopyAction>
        <CopyAction value={body} label={`Copy the ${label}`}>
          Email
        </CopyAction>
        {recipient ? (
          <CopyAction value={recipient} label={`Copy the address for the ${label}`}>
            Address
          </CopyAction>
        ) : null}
        <Button asChild size="sm">
          <a
            href={buildMailto({ to: recipient, subject, body })}
            aria-label={`Open the ${label} in your email app`}
            onClick={onOpenEmail}
          >
            <Mail aria-hidden="true" />
            Open in email app
          </a>
        </Button>
        <Button asChild size="sm" variant="outline">
          <a
            href={gmailComposeUrl({ to: recipient, subject, body })}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open the ${label} in Gmail (opens in a new tab)`}
            onClick={onOpenEmail}
          >
            Gmail
          </a>
        </Button>
        <Button asChild size="sm" variant="outline">
          <a
            href={outlookComposeUrl({ to: recipient, subject, body })}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open the ${label} in Outlook (opens in a new tab)`}
            onClick={onOpenEmail}
          >
            Outlook
          </a>
        </Button>
      </div>
      <SendYourselfNote />
    </div>
  );
}
