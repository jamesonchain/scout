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
