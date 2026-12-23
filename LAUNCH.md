# Launching Scout

The exact steps to take Scout from the sandbox to production on your own
domain. Work through them in order. `scout.example.com` stands for your
domain everywhere below: replace it with the real one.

Before you start you need: the domain, with access to its DNS; a Vercel
account; a production Polar account at polar.sh (not sandbox.polar.sh); and
the Google Cloud, Resend, Cloudflare, Inngest, Neon, R2, Sentry and PostHog
accounts you already use in development.

## 1. Production database

Scout uses Neon in Frankfurt; Vercel functions are pinned to `fra1`
(`vercel.json`) so every query stays in the same region.

1. In Neon, create a `production` branch (or a new project in
   `aws-eu-central-1`) and copy its **pooled** connection string.
2. From your machine, apply every migration and the plans to it:
   ```bash
   DATABASE_URL="postgresql://…pooled…" pnpm db:migrate
   DATABASE_URL="postgresql://…pooled…" pnpm db:seed
   ```
   Both are safe to run again. Run `db:migrate` the same way after any
   future release that adds a migration in `drizzle/`.

## 2. Deploy to Vercel on your domain

1. Import `jamesonchain/scout` in Vercel (framework: Next.js; the defaults
   are right), on Node 24.
2. In **Settings → Domains**, add `scout.example.com` and create the DNS
   record Vercel shows. If you also add `www`, redirect it to the apex (or
   the other way round), so there is one canonical address.
3. In **Settings → Environment Variables**, for **Production**, add every
   variable from `.env.example`. These change from development:

   | Variable | Production value |
   | --- | --- |
   | `NEXT_PUBLIC_APP_URL` | `https://scout.example.com` (no trailing slash) |
   | `BETTER_AUTH_URL` | `https://scout.example.com` |
   | `BETTER_AUTH_SECRET` | a new secret: `openssl rand -base64 32` |
   | `DATABASE_URL` | the production pooled URL from step 1 |
   | `ADMIN_EMAILS` | your own address(es), comma separated |
   | `POLAR_*` | from step 3 |
   | `EMAIL_FROM` | an address on the domain verified in step 4 |
   | `SENTRY_AUTH_TOKEN` | a Sentry org token, so source maps upload |

   `NEXT_PUBLIC_APP_URL` is built into the pages: after changing it,
   redeploy. Every canonical tag, share image, sitemap entry, report and
   proposal link comes from it.
4. Deploy. The app checks every variable when it starts and names any
   that is missing or invalid, so a typo shows up in the build or function
   logs straight away.
