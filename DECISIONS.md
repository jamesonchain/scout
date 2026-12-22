# Decisions

A running log of product and engineering decisions, newest at the bottom.
Each entry: what was decided, and why.

## 2026-12-22 — Local commits until GitHub access for jamesonchain is available

The local `gh` CLI is authenticated as a different account, so `jamesonchain/scout`
cannot be created or pushed to yet. Work continues with one small commit per
change. Once access exists, commits are pushed one at a time in order
(`git push origin <sha>:refs/heads/main` per commit) so history and CI see each
commit individually.

Update: access was granted the same day. The repo was created public and all
earlier commits were pushed individually, oldest first. Every commit since is
pushed immediately.

## 2026-12-22 — Stage 1 foundation choices

- **Primary color vs accent.** Scout orange (#F97316) with white text is 2.8:1
  contrast, which fails WCAG AA. Primary buttons use zinc (near black / near
  white); orange is the accent for focus rings, highlights, charts and a `brand`
  button variant that uses dark text on orange (≈7:1).
- **IDs.** Text primary keys with readable prefixes (`ws_…`, `lead_…`), generated
  with Web Crypto and rejection sampling. Users use Better Auth's own ids.
- **Database driver.** `drizzle-orm/neon-serverless` (WebSocket pool) instead of
  neon-http, because the credit ledger and webhook handlers need interactive
  transactions.
- **Column naming.** camelCase in TypeScript, snake_case in Postgres via
  Drizzle's `casing: "snake_case"`.
- **Money and costs.** Money in integer cents. API costs in integer
  micro-dollars (`cost_micro_usd`) so sub-cent prices stay exact.
- **Credits.** Append-only `credit_ledger`; balance is `SUM(delta)`. Every row
  has a unique idempotency key so webhook retries never double-grant.
- **Scan cache.** Scans are global per domain with `expires_at` (14 days), so
  one workspace's scan is reused by others.
- **Plans.** Pricing lives in `src/config/plans.ts` and is upserted into the
  `plans` table by `pnpm db:seed`. Provider product ids stay in env.
- **AI provider.** Google Gemini through the official SDK, behind one AI
  interface so the provider can be swapped.
