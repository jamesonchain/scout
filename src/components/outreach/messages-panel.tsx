"use client";

import { AlertTriangle, FileText, MessageSquare, Phone, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { generateMessagesAction } from "@/app/(app)/leads/outreach-actions";
import { markContactedAction } from "@/app/(app)/pipeline/actions";
import { Button } from "@/components/ui/button";
import { FOLLOW_UP_DELAYS_DAYS } from "@/config/outreach";
import { telUrl } from "@/lib/outreach/links";
import { MessageCard } from "./message-card";
import { OutreachSkeleton } from "./outreach-skeleton";

export type MessagesPanelData = {
  opener: string;
  followUps: string[];
  callScript: { opening: string; offer: string; priceAnswer: string };
  /** Already formatted on the server, e.g. "2 hours ago". */
  written: string;
};

type Props = {
  leadId: string;
  messages: MessagesPanelData | null;
  /** The business's number in international form, or null when Scout could not place it. */
  phone: string | null;
  /** The number as the business writes it, for display. */
  phoneLabel: string;
  /** The number the business publishes on WhatsApp, or null: a phone alone is never assumed to be on it. */
  whatsapp?: string | null;
  aiConfigured: boolean;
  /** False for a business with no website: the messages pitch a first site. */
  hasWebsite?: boolean;
};

/**
 * Outreach for a business with a phone but no email: a WhatsApp or SMS
 * opener, two follow ups and a 30 second call script. When the AI writer
 * fails, says why and offers the ready-made template instead.
 */
export function MessagesPanel({ leadId, messages, phone, phoneLabel, whatsapp = null, aiConfigured, hasWebsite = true }: Props) {
  const router = useRouter();
  const [generating, startGenerate] = useTransition();
  const [failure, setFailure] = useState<string | null>(null);

  const generate = (useTemplate = false) =>
    startGenerate(async () => {
      const result = await generateMessagesAction(leadId, { useTemplate });
      if (!result.ok) {
        if (result.templateAvailable && !messages) setFailure(result.error);
        else
          toast.error(result.error, {
            action: result.templateAvailable ? { label: "Use the template", onClick: () => generate(true) } : undefined,
          });
        return;
      }
      setFailure(null);
      toast.success(useTemplate ? "Template filled in with this lead's details." : "Messages written. Edit them, then send from your phone.");
      router.refresh();
    });

  const markContacted = () =>
    void markContactedAction(leadId).then((result) => {
      if (result.ok && result.moved) {
        toast.success("Moved to Contacted on your pipeline");
        router.refresh();
      }
    });

  if (generating) return <OutreachSkeleton />;

  if (!messages) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed px-6 py-10 text-center">
        <div className="flex size-10 items-center justify-center rounded-lg bg-brand-subtle">
          <MessageSquare className="size-5 text-brand" aria-hidden="true" />
        </div>
        <div className="flex max-w-md flex-col gap-1">
          <p className="font-medium">Write the first message</p>
          <p className="text-sm text-muted-foreground">
            Scout found a phone number for this business but no email. Get a short WhatsApp or SMS opener, two follow ups
            and a 30 second call script{hasWebsite ? ", built on this site's real issues." : ". Uses 1 credit the first time."}
          </p>
        </div>
        {failure ? (
          <div role="alert" className="flex max-w-md items-start gap-2 rounded-md border border-warning/40 bg-warning-subtle px-3 py-2 text-left text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
            <p>
              {failure} <span className="text-muted-foreground">You can still start from a ready made template with this lead&apos;s details.</span>
            </p>
          </div>
        ) : null}
        <div className="flex flex-wrap justify-center gap-2">
          {aiConfigured ? (
            <Button onClick={() => generate()} variant={failure ? "outline" : "default"}>
              <MessageSquare aria-hidden="true" />
              {failure ? "Try the AI again" : "Write messages"}
            </Button>
          ) : null}
          {failure || !aiConfigured ? (
            <Button onClick={() => generate(true)}>
              <FileText aria-hidden="true" />
              Use the template
            </Button>
          ) : null}
        </div>
        {!aiConfigured ? (
          <p className="text-xs text-muted-foreground">AI writing turns on once AI_API_KEY is set. The template uses this lead&apos;s real details.</p>
        ) : null}
      </div>
    );
  }

  const [first, second] = FOLLOW_UP_DELAYS_DAYS;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          To <span className="num text-foreground">{phoneLabel}</span> · written {messages.written}
          {phone ? null : " · Scout couldn't add a country code, so WhatsApp and calling are off"}
        </p>
        <Button size="sm" variant="ghost" onClick={() => generate()}>
          <RefreshCw aria-hidden="true" />
          Rewrite
        </Button>
      </div>
      <MessageCard key={messages.opener} label="First message" hint="WhatsApp or SMS" text={messages.opener} phone={phone} whatsapp={whatsapp} onContact={markContacted} />
      {messages.followUps.map((text, i) => (
        <MessageCard
          key={text}
          label={`Follow up ${i + 1}`}
          hint={`If no reply after ${i === 0 ? first : second} days`}
          text={text}
          phone={phone}
          whatsapp={whatsapp}
          onContact={markContacted}
        />
      ))}
      <section aria-labelledby={`${leadId}-call`} className="flex flex-col gap-3 rounded-lg border p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 id={`${leadId}-call`} className="text-sm font-medium">
            30 second call script
          </h3>
          {phone ? (
            <Button asChild size="sm" variant="outline">
              <a href={telUrl(phone)} onClick={markContacted}>
                <Phone aria-hidden="true" />
                Call
              </a>
            </Button>
          ) : null}
        </div>
        <dl className="flex flex-col gap-3 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Open with</dt>
            <dd>{messages.callScript.opening}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">The offer</dt>
            <dd>{messages.callScript.offer}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">If they ask &ldquo;how much does it cost?&rdquo;</dt>
            <dd>{messages.callScript.priceAnswer}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
