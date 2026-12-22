# Scout

Scout is a SaaS web app. This repository is currently the project skeleton:
Next.js (App Router), TypeScript (strict), Tailwind CSS and ESLint, with
environment validation in place. Features come next.

## Requirements

- Node.js 20.9 or later
- pnpm

## Install

```bash
git clone https://github.com/jamesonchain/scout.git
cd scout
pnpm install
```

## Configure `.env.local`

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in the values. Every variable is listed and grouped
in `.env.example` with a comment explaining what it is for.

These are **required** now (validated by `src/env.ts`):

| Variable | What to put |
| --- | --- |
| `DATABASE_URL` | Postgres connection string |
| `BETTER_AUTH_SECRET` | Random string, 32+ characters (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | App URL, e.g. `http://localhost:3000` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | From a Google Cloud OAuth client |
| `RESEND_API_KEY` | From your Resend dashboard |
| `EMAIL_FROM` | Sender, e.g. `Scout <hello@yourdomain.com>` |
| `NEXT_PUBLIC_APP_URL` | App URL, e.g. `http://localhost:3000` |

Everything else is optional for now. If a required variable is missing or
invalid, the app fails with an error naming each one.

`.env.local` is git-ignored. Never commit it.

## Run

```bash
pnpm dev      # development server at http://localhost:3000
pnpm build    # production build
pnpm start    # run the production build
pnpm lint     # lint
```
