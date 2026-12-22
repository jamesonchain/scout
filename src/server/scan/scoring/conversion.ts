import type { CategoryResult, IssueDraft, ScanInput } from "../types";
import { penaltyScore } from "./weights";

/** Ways for a visitor to become a customer: a form, a tappable phone number, booking or quotes. */
export function scoreConversion({ html }: ScanInput): CategoryResult {
  if (!html) return { score: null, issues: [] };
  const issues: IssueDraft[] = [];

  if (html.forms.contactForms === 0) {
    const hasEmail = html.emailLinks.length > 0;
    issues.push({
      code: "no_contact_form",
      category: "conversion",
      severity: hasEmail ? "medium" : "high",
      title: "No contact form",
      description: hasEmail
        ? "Visitors can only get in touch by opening their own email app, and many will not bother."
        : "There is no form for visitors to send an enquiry, so anyone who does not want to call has no way to reach the business.",
      fix: "Add a short enquiry form (name, phone or email, message) on the home and contact pages.",
    });
  }
  if (html.phoneLinks.length === 0) {
    issues.push({
      code: "no_click_to_call",
      category: "conversion",
      severity: "high",
      title: "Phone number is not tappable",
      description: "Phone visitors cannot tap to call, so they have to copy or memorise the number, and many give up.",
      fix: "Make the phone number a tap-to-call link and show it in the header on mobile.",
    });
  }
  if (!html.booking.hasBookingLink && !html.quoteRequest) {
    issues.push({
      code: "no_online_booking",
      category: "conversion",
      severity: "medium",
      title: "No online booking or quotes",
      description: "Visitors cannot book an appointment or request a quote online, which is how a growing share of customers prefer to buy.",
      fix: "Add a \"Book now\" or \"Get a free quote\" button linked to a booking tool or a quote form.",
    });
  }
  return { score: penaltyScore(issues), issues };
}
