"use client";

import { ExternalLink, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { chatMessage, whatsappChatUrl } from "@/lib/outreach/links";

export type OutreachChannels = {
  /** WhatsApp numbers the business publishes. */
  whatsapp: string[];
  /** Its own Instagram and Facebook pages. */
  socials: { network: "instagram" | "facebook"; url: string }[];
};

const NETWORK_LABELS = { instagram: "Instagram", facebook: "Facebook" };

/**
 * Other ways to reach the business with the same pitch: WhatsApp with the
 * message typed in, or its own Instagram or Facebook page to message there.
 * Nothing is sent until the user presses send in that app.
 */
export function OtherChannels({
  channels,
  body,
  senderName,
  onOpen,
}: {
  channels: OutreachChannels;
  body: string;
  senderName: string | null;
  onOpen?: () => void;
}) {
  const whatsapp = channels.whatsapp[0] ? whatsappChatUrl(channels.whatsapp[0], chatMessage(body, senderName)) : null;
  if (!whatsapp && channels.socials.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground">Or reach them where they already are</p>
      <div className="flex flex-wrap items-center gap-2">
        {whatsapp ? (
          <Button asChild size="sm" variant="outline">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" onClick={onOpen}>
              <MessageCircle aria-hidden="true" />
              WhatsApp
              <span className="sr-only"> (opens in a new tab with the message typed in)</span>
            </a>
          </Button>
        ) : null}
        {channels.socials.map((social) => (
          <Button key={social.network} asChild size="sm" variant="outline">
            <a href={social.url} target="_blank" rel="noopener noreferrer" onClick={onOpen}>
              <ExternalLink aria-hidden="true" />
              {NETWORK_LABELS[social.network]}
              <span className="sr-only"> page (opens in a new tab)</span>
            </a>
          </Button>
        ))}
      </div>
    </div>
  );
}
