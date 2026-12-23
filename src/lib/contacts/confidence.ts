export type Confidence = "high" | "medium" | "low";

export type ConfidenceInput =
  | {
      kind: "email";
      source: "website" | "listing";
      /** Linked as mailto, or only written in the page text. */
      how?: "mailto" | "text";
      /** On the business's own domain. */
      onDomain: boolean;
      /** On a personal mailbox provider like Gmail. */
      freeMail: boolean;
      /** The domain has MX records; null when not checked. */
      mxValid: boolean | null;
    }
  | { kind: "phone" | "whatsapp" | "form" | "social"; source: "website" | "listing" }
  | { kind: "person"; source: "website" };

/**
 * How sure Scout is that a contact reaches the business. High: published by
 * the business itself in a form that is hard to get wrong (a mailto on its
 * own domain, a tel link, its own form). Medium: likely right but second hand
 * or read from text. Low: an email whose domain takes no mail, or one on a
 * domain that is neither the business's nor a mailbox provider.
 */
export function contactConfidence(input: ConfidenceInput): Confidence {
  switch (input.kind) {
    case "email": {
      if (input.mxValid === false) return "low";
      if (input.onDomain) return input.source === "website" && input.how !== "text" ? "high" : "medium";
      return input.freeMail ? "medium" : "low";
    }
    case "phone":
    case "whatsapp":
    case "form":
      return "high";
    case "social":
      return input.source === "website" ? "high" : "medium";
    case "person":
      return "medium";
  }
}

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
};
