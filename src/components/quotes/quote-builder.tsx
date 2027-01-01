"use client";

import { BookmarkPlus, FileText, Plus, RotateCcw, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { createProposalFromQuoteAction, deleteQuoteServiceAction, saveQuoteServiceAction } from "@/app/(app)/leads/quote-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { PAYMENT_TERMS, type PaymentTermsId } from "@/config/quote";
import { routes } from "@/config/routes";
import { centsToInput, parseMoneyInput } from "@/lib/money";
import { formatCurrency } from "@/lib/quotes/currency";
import { priceQuote } from "@/lib/quotes/quote";
import { MAX_LINE_HOURS } from "@/lib/quotes/schema";
import type { QuoteLine } from "@/lib/quotes/scope";
import type { QuoteContext } from "@/lib/quotes/quote";
import type { SavedService } from "@/lib/quotes/quote";

/** A line as typed: hours and price stay text until they parse. */
type Row = { id: string; title: string; description: string; hours: string; price: string };

/** The label every suggested price carries. */
export const QUOTE_DISCLAIMER = "Suggested from your rate and the work needed. You set the final price.";

let nextId = 0;
const newId = () => `custom-${++nextId}`;

const toRow = (line: QuoteLine): Row => ({
  id: line.id,
  title: line.title,
  description: line.description,
  hours: String(line.hours),
  price: line.priceCents !== null ? centsToInput(line.priceCents) : "",
});

/** Hours as typed, or 0 while blank or unreadable. */
const parseHours = (text: string) => {
  const value = Number(text.trim().replace(",", "."));
  return Number.isFinite(value) && value >= 0 ? Math.min(value, MAX_LINE_HOURS) : 0;
};

const toLine = (row: Row): QuoteLine => ({
  id: row.id,
  title: row.title,
  description: row.description,
  hours: parseHours(row.hours),
  priceCents: row.price.trim() ? parseMoneyInput(row.price) : null,
});

/**
 * Prices a job: Scout's suggested line items for the lead, each hours ×
 * the person's rate (or a price they type), a total with a ±20% range, then
 * one click to a proposal with payment terms. Lines can be edited, added,
 * removed and saved as reusable services.
 */
export function QuoteBuilder({ context }: { context: QuoteContext }) {
  const router = useRouter();
  const ids = useId();
  const { pricing } = context;
  const currency = pricing.currency;
  const [rows, setRows] = useState<Row[]>(() => context.scope.lines.map(toRow));
  const [rate, setRate] = useState(pricing.hourlyRateCents !== null ? centsToInput(pricing.hourlyRateCents) : "");
  const [terms, setTerms] = useState<PaymentTermsId>("half_upfront");
  const [services, setServices] = useState<SavedService[]>(context.services);
  const [creating, startCreate] = useTransition();

  const rateCents = parseMoneyInput(rate) ?? 0;
  const quote = priceQuote(rows.map(toLine), { rateCents, minimumCents: pricing.minimumPriceCents });
  const money = (cents: number) => formatCurrency(cents, currency);
  const update = (id: string, patch: Partial<Row>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const addRow = (row: Omit<Row, "id">) => setRows((all) => [...all, { ...row, id: newId() }]);

  const saveService = async (row: Row) => {
    const line = toLine(row);
    if (!line.title.trim()) {
      toast.error("Name the item before saving it as a service.");
      return;
    }
    const result = await saveQuoteServiceAction({ title: line.title, description: line.description, hours: line.hours, priceCents: line.priceCents });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setServices((all) => [...all, result.service].sort((a, b) => a.title.localeCompare(b.title)));
    toast.success(`Saved “${result.service.title}” to your services`);
  };

  const removeService = async (service: SavedService) => {
    const result = await deleteQuoteServiceAction(service.id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setServices((all) => all.filter((s) => s.id !== service.id));
  };

  const createProposal = () =>
    startCreate(async () => {
      const lines = rows.map(toLine).filter((line) => line.title.trim());
      const result = await createProposalFromQuoteAction(context.lead.id, {
        lines,
        rateCents,
        minimumCents: pricing.minimumPriceCents,
        currency,
        paymentTerms: terms,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.replacedDraft ? "Your draft proposal now has this quote" : "Proposal created from your quote");
      router.push(routes.proposal(result.proposalId));
    });

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">
        {context.scope.reasons.length > 0 ? (
          <section aria-labelledby={`${ids}-why`} className="flex flex-col gap-2 rounded-lg border bg-muted/40 px-4 py-3">
            <h2 id={`${ids}-why`} className="text-sm font-medium">
              Why this scope
            </h2>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
              {context.scope.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby={`${ids}-lines`} className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id={`${ids}-lines`} className="text-sm font-medium">
              Line items
            </h2>
            <Button type="button" variant="ghost" size="sm" onClick={() => setRows(context.scope.lines.map(toRow))}>
              <RotateCcw aria-hidden="true" />
              Back to the suggestion
            </Button>
          </div>
          {rows.length === 0 ? (
            <p className="rounded-lg border px-4 py-6 text-sm text-muted-foreground">No items yet. Add one below or pick a saved service.</p>
          ) : (
            <ol className="flex flex-col divide-y rounded-lg border">
              {rows.map((row, i) => {
                const priced = quote.lines[i]!;
                const label = row.title.trim() || `Item ${i + 1}`;
                return (
                  <li key={row.id} data-quote-line={row.id} className="flex flex-col gap-3 p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start">
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <Input
                          aria-label={`Item ${i + 1} name`}
                          value={row.title}
                          onChange={(e) => update(row.id, { title: e.target.value })}
                          maxLength={120}
                          className="font-medium"
                        />
                        <Input
                          aria-label={`${label} description`}
                          value={row.description}
                          onChange={(e) => update(row.id, { description: e.target.value })}
                          placeholder="What's included"
                          maxLength={400}
                          className="text-sm text-muted-foreground"
                        />
                      </div>
                      <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row md:items-end md:gap-2">
                        <div className="flex flex-col gap-1">
                          <Label htmlFor={`${ids}-${row.id}-hours`} className="text-xs text-muted-foreground">
                            Hours
                          </Label>
                          <Input
                            id={`${ids}-${row.id}-hours`}
                            aria-label={`${label} hours`}
                            inputMode="decimal"
                            value={row.hours}
                            onChange={(e) => update(row.id, { hours: e.target.value })}
                            disabled={row.price.trim() !== ""}
                            className="num w-full md:w-20"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label htmlFor={`${ids}-${row.id}-price`} className="text-xs text-muted-foreground">
                            Price
                          </Label>
                          <Input
                            id={`${ids}-${row.id}-price`}
                            aria-label={`${label} price`}
                            inputMode="decimal"
                            value={row.price}
                            onChange={(e) => update(row.id, { price: e.target.value })}
                            placeholder={centsToInput(priced.amountCents)}
                            className="num w-full md:w-28"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="num">
                        {row.price.trim()
                          ? parseMoneyInput(row.price) === null
                            ? "Enter a price like 250 or 1,250.50"
                            : `Your price: ${money(priced.amountCents)}`
                          : `${priced.hours} h × ${money(rateCents)} = ${money(priced.amountCents)}`}
                      </span>
                      <span className="flex gap-1">
                        <Button type="button" variant="ghost" size="xs" aria-label={`Save as service: ${label}`} onClick={() => void saveService(row)}>
                          <BookmarkPlus aria-hidden="true" />
                          Save as service
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          aria-label={`Remove ${label}`}
                          onClick={() => setRows((all) => all.filter((r) => r.id !== row.id))}
                        >
                          <Trash2 aria-hidden="true" />
                          Remove
                        </Button>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <div className="flex flex-col gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() => addRow({ title: "", description: "", hours: "1", price: "" })}
            >
              <Plus aria-hidden="true" />
              Add item
            </Button>
            {services.length > 0 ? (
              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-medium text-muted-foreground">Your services</h3>
                <ul className="flex flex-wrap gap-2">
                  {services.map((service) => (
                    <li key={service.id} className="inline-flex items-center rounded-md border">
                      <button
                        type="button"
                        aria-label={`Add ${service.title} ${service.priceCents !== null ? money(service.priceCents) : `${service.hours} h`}`}
                        onClick={() =>
                          addRow({
                            title: service.title,
                            description: service.description,
                            hours: String(service.hours),
                            price: service.priceCents !== null ? centsToInput(service.priceCents) : "",
                          })
                        }
                        className="min-h-8 rounded-l-md px-2.5 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        {service.title}
                        <span className="num ml-1.5 text-xs text-muted-foreground">
                          {service.priceCents !== null ? money(service.priceCents) : `${service.hours} h`}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeService(service)}
                        aria-label={`Delete the saved service ${service.title}`}
                        className="flex min-h-8 items-center rounded-r-md border-l px-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <aside aria-label="Quote total" className="lg:sticky lg:top-20 lg:self-start">
        <Card>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${ids}-rate`}>Hourly rate ({currency.toUpperCase()})</Label>
              <Input
                id={`${ids}-rate`}
                inputMode="decimal"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                placeholder="50"
                aria-describedby={`${ids}-rate-hint`}
                className="num w-32"
              />
              <p id={`${ids}-rate-hint`} className="text-xs text-muted-foreground">
                {pricing.hourlyRateCents === null ? (
                  <>
                    Save your rate and currency in your{" "}
                    <Link href={`${routes.settingsOutreach}#sender-profile`} className="underline underline-offset-2 hover:text-foreground">
                      sender profile
                    </Link>{" "}
                    so every quote starts with it.
                  </>
                ) : (
                  <>
                    From your{" "}
                    <Link href={`${routes.settingsOutreach}#sender-profile`} className="underline underline-offset-2 hover:text-foreground">
                      sender profile
                    </Link>
                    . A change here is for this quote only.
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-col gap-1 border-t pt-4">
              <p className="flex items-baseline justify-between gap-2 text-sm text-muted-foreground">
                <span>Hours</span>
                <span className="num">{quote.hours}</span>
              </p>
              <p className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium">Total</span>
                <span className="num text-2xl font-semibold" data-quote-total="">
                  {money(quote.totalCents)}
                </span>
              </p>
              <p className="num text-sm text-muted-foreground" data-quote-range="">
                Range {money(quote.lowCents)} to {money(quote.highCents)}
              </p>
              {quote.minimumApplied && pricing.minimumPriceCents !== null ? (
                <p className="text-xs text-muted-foreground">
                  Raised from {money(quote.subtotalCents)} to your minimum project price.
                </p>
              ) : null}
              <p className="mt-2 rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">{QUOTE_DISCLAIMER}</p>
            </div>

            <div className="flex flex-col gap-1.5 border-t pt-4">
              <Label htmlFor={`${ids}-terms`}>Payment terms</Label>
              <Select value={terms} onValueChange={(value) => setTerms(value as PaymentTermsId)}>
                <SelectTrigger id={`${ids}-terms`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(PAYMENT_TERMS) as PaymentTermsId[]).map((id) => (
                    <SelectItem key={id} value={id}>
                      {PAYMENT_TERMS[id].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {context.proposalsAllowed ? (
              <div data-mobile-sticky-actions="" className="flex flex-col gap-2">
                <Button onClick={createProposal} disabled={creating || quote.totalCents === 0} className="w-full">
                  {creating ? <Spinner /> : <FileText aria-hidden="true" />}
                  Turn into a proposal
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-sm text-muted-foreground">Proposals are part of Pro and Agency. The quote itself is yours to use either way.</p>
                <div data-mobile-sticky-actions="">
                  <Button asChild variant="outline" className="w-full">
                    <Link href={routes.settingsBilling}>See plans</Link>
                  </Button>
                </div>
              </div>
            )}
            {quote.totalCents === 0 ? (
              <p className="text-xs text-muted-foreground">Add your hourly rate or a price to make a proposal.</p>
            ) : null}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
