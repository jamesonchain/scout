# Scout

Scout helps freelancers and small agencies find local businesses with weak
websites, audit them in seconds, send a branded report and close the deal.

**Stack:** Next.js (App Router, server actions) · TypeScript strict ·
Tailwind CSS v4 · shadcn/ui on Radix · Drizzle ORM on Postgres (Neon) ·
Better Auth · Inngest · Cloudflare R2 · Resend · Polar · Google Gemini ·
PostHog · Sentry · Vitest · Playwright. Deploys to Vercel.

Product and engineering decisions are logged in [DECISIONS.md](DECISIONS.md).

## Requirements

- Node.js 22 or later
- pnpm 11
- A Postgres database (a free [Neon](https://neon.tech) project works)

## Setup

```bash
git clone https://github.com/jamesonchain/scout.git
cd scout
pnpm install
cp .env.example .env.local   # then fill in the values, see below
pnpm db:migrate              # create the tables
pnpm db:seed                 # insert the plans
pnpm dev                     # http://localhost:3000
```

## Environment variables

Every variable is listed in [.env.example](.env.example), grouped with a
comment saying what it is for. `src/env.ts` validates them with Zod at
startup and names any variable that is missing or invalid.

Required from the start:

| Variable | What to put |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Neon: use the pooled URL) |
| `BETTER_AUTH_SECRET` | 32+ random characters: `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | App URL, e.g. `http://localhost:3000` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth client |
| `RESEND_API_KEY` | Resend dashboard → API keys |
| `EMAIL_FROM` | Verified sender, e.g. `Scout <hello@yourdomain.com>` |
| `NEXT_PUBLIC_APP_URL` | App URL, e.g. `http://localhost:3000` |

Everything else is optional until the stage that uses it. Sentry and PostHog
switch on automatically when `SENTRY_DSN` and `NEXT_PUBLIC_POSTHOG_KEY` are
set. `.env.local` is git-ignored; never commit it.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm typecheck` | TypeScript, no emit |
| `pnpm lint` | ESLint |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:e2e` | Playwright smoke tests against a production build |
| `pnpm db:generate` | Generate a migration from schema changes |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` | Upsert reference data (plans) |
| `pnpm db:studio` | Browse the database |

Run `pnpm exec playwright install chromium` once before the first e2e run.
