"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Textarea } from "@/components/ui/textarea";
import { currencySymbol, formatCurrency } from "@/lib/quotes/currency";
import { parseMoneyInput } from "@/lib/money";
import { PROPOSAL_LIMITS } from "@/lib/proposals/schema";

export type ScopeRow = { key: string; title: string; description: string; price: string };

type Props = {
  items: ScopeRow[];
  onChange: (items: ScopeRow[]) => void;
  /** Errors by field path, e.g. "items.1.price". */
  errors: Record<string, string>;
  disabled?: boolean;
  /** Lowercase ISO code the prices are in. */
  currency?: string;
};

let counter = 0;
export const newScopeRow = (): ScopeRow => ({ key: `row-${++counter}`, title: "", description: "", price: "" });

/** The priced lines of a proposal: add, edit, reorder and remove. Shows the running total. */
export function ScopeItemsEditor({ items, onChange, errors, disabled, currency = "usd" }: Props) {
  const update = (index: number, patch: Partial<ScopeRow>) =>
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const move = (index: number, delta: number) => {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  };
  const total = items.reduce((sum, item) => sum + (parseMoneyInput(item.price) ?? 0), 0);

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-3">
        {items.map((item, i) => {
          const base = `items.${i}`;
          return (
            <li key={item.key} className="flex flex-col gap-3 rounded-lg border p-4">
              <div className="flex items-start gap-3">
                <span className="num mt-2 w-5 shrink-0 text-xs text-muted-foreground" aria-hidden="true">
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <label htmlFor={`${item.key}-title`} className="sr-only">
                      Item {i + 1} name
                    </label>
                    <Input
                      id={`${item.key}-title`}
                      value={item.title}
                      onChange={(e) => update(i, { title: e.target.value })}
                      placeholder="What you'll deliver"
                      maxLength={PROPOSAL_LIMITS.itemTitle}
                      disabled={disabled}
                      aria-invalid={errors[`${base}.title`] ? true : undefined}
                      className="font-medium"
                    />
                    {errors[`${base}.title`] ? (
                      <p role="alert" className="text-xs text-danger">
                        {errors[`${base}.title`]}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-1 sm:w-36">
                    <label htmlFor={`${item.key}-price`} className="sr-only">
                      Item {i + 1} price
                    </label>
                    <InputGroup>
                      <InputGroupAddon>{currencySymbol(currency)}</InputGroupAddon>
                      <InputGroupInput
                        id={`${item.key}-price`}
                        value={item.price}
                        onChange={(e) => update(i, { price: e.target.value })}
                        inputMode="decimal"
                        placeholder="0"
                        disabled={disabled}
                        aria-invalid={errors[`${base}.price`] ? true : undefined}
                        className="text-right font-mono"
                      />
                    </InputGroup>
                    {errors[`${base}.price`] ? (
                      <p role="alert" className="text-xs text-danger">
                        {errors[`${base}.price`]}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 pl-8">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <label htmlFor={`${item.key}-description`} className="sr-only">
                    Item {i + 1} description
                  </label>
                  <Textarea
                    id={`${item.key}-description`}
                    value={item.description}
                    onChange={(e) => update(i, { description: e.target.value })}
                    placeholder="Details the client should know (optional)"
                    rows={2}
                    maxLength={PROPOSAL_LIMITS.itemDescription}
                    disabled={disabled}
                    className="min-h-0 text-sm"
                  />
                </div>
                {disabled ? null : (
                  <div className="flex shrink-0 gap-0.5">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      aria-label={`Move item ${i + 1} up`}
                    >
                      <ArrowUp aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => move(i, 1)}
                      disabled={i === items.length - 1}
                      aria-label={`Move item ${i + 1} down`}
                    >
                      <ArrowDown aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => onChange(items.filter((_, j) => j !== i))}
                      disabled={items.length === 1}
                      aria-label={`Remove item ${i + 1}`}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {errors.items ? (
        <p role="alert" className="text-xs text-danger">
          {errors.items}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-4">
        {disabled ? (
          <span />
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange([...items, newScopeRow()])}
            disabled={items.length >= PROPOSAL_LIMITS.items}
          >
            <Plus aria-hidden="true" />
            Add item
          </Button>
        )}
        <p className="text-sm" aria-live="polite">
          <span className="text-muted-foreground">Total </span>
          <span className="num text-base font-semibold">{formatCurrency(total, currency)}</span>
        </p>
      </div>
    </div>
  );
}
