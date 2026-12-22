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
