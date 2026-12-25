# Launching Scout

The exact steps to take Scout from the sandbox to production on
`tryscout.website`. Work through them in order. To launch on another domain,
replace `tryscout.website` everywhere below.

Before you start you need: the domain, with access to its DNS; a Netlify
account and the Netlify CLI (`npm i -g netlify-cli`, then `netlify login`);
a production Polar account at polar.sh (not sandbox.polar.sh); and
the Google Cloud, Resend, Cloudflare, Inngest, Neon, R2, Sentry and PostHog
accounts you already use in development.

## 1. Production database

Production has its own Neon project, separate from development, in
`aws-us-east-2` (Ohio). Netlify runs functions in US East (`cmh`) unless the
team is on Pro, so the database sits next to them and each query stays in
one region. If you move to Pro and pick another functions region, move the
database with it (and update the privacy policy, which names the region).

1. In Neon, create a project in `aws-us-east-2` and copy both its
   **pooled** connection string (for the app) and its direct one (for
   migrations):
   ```bash
   neonctl projects create --name "Scout Production" --region-id aws-us-east-2
   ```
2. From your machine, apply every migration and the plans to it:
   ```bash
   DATABASE_URL="postgresql://…direct…" pnpm db:migrate
   DATABASE_URL="postgresql://…direct…" pnpm db:seed
   ```
   Both are safe to run again. Run `db:migrate` the same way after any
   future release that adds a migration in `drizzle/`.
3. If the database already has leads (for example it was copied from
   development), bring their Opportunity Scores up to the current formula:
   ```bash
   DATABASE_URL="postgresql://…direct…" pnpm leads:rescore
   ```
   Safe to run again; it only writes scores that changed.

## 2. Deploy to Netlify on your domain

`netlify.toml` holds the build settings (`pnpm build`, Node 24, hoisted
pnpm installs). Netlify runs Next.js with its OpenNext runtime,
`@netlify/plugin-nextjs`, installed in the site's settings (step 2).

1. Create the project; the CLI links this folder to it. Scout's project is
   `tryscout-519` (Netlify added the number because `tryscout` was taken):
   ```bash
   netlify sites:create --name tryscout --account-slug jamesonchain
   ```
2. Connect the repository so every push to `main` builds on Netlify's Linux
   machines (a deploy from your Mac would ship macOS image binaries). In
   the dashboard: **Project configuration → Build & deploy → Continuous
   deployment → Link repository → GitHub → `jamesonchain/scout`**, branch
   `main`. Scout's was linked without the dashboard, the way
   `netlify init --manual` does it: `netlify api createDeployKey`, the
   public key added to the repo as a read-only deploy key
   (`gh repo deploy-key add`), `netlify api updateSite` with the repo,
   branch and key, and a GitHub webhook (push and pull request events) to
   the `deploy_hook` URL that call returns.
   - Linked that way, the site does not get the Next.js runtime, and Netlify
     publishes `.next` as plain files, so every page is a 404 and the deploy
     lists no functions. Install it in the site's settings:
     `netlify api updateSite --data '{"site_id":"…","body":{"plugins":[{"package":"@netlify/plugin-nextjs"}]}}'`.
   - Team accounts can start with **Visitor access** (Netlify login) on
     every deploy, which answers 401 to the public. Keep it for previews
     only: **Project configuration → General → Visitor access → Non
     production deploys**, or `"sso_login_context":"non_production"`.
3. **Domain management → Add a domain**: `tryscout.website`, then add
   `www.tryscout.website` too; Netlify redirects `www` to the apex. At your
   DNS host, point the apex at Netlify's load balancer with an A record to
   `75.2.60.5`, and `www` at `tryscout-519.netlify.app` with a CNAME. On
   Cloudflare keep both records **DNS only** (grey cloud), so Netlify can
   issue the HTTPS certificate and see real visitor addresses. Leave the
   mail records (Email Routing MX and SPF, Resend's DKIM, `send` and DMARC)
   as they are.
4. Set every variable from `.env.example` for production. Variables in
   `netlify.toml` do not reach functions, so set them on the project, with
   the CLI (`netlify env:set NAME value --context production`) or in bulk
   from a file you delete afterwards (`netlify env:import file.env`). These
   change from development:

   | Variable | Production value |
   | --- | --- |
   | `NEXT_PUBLIC_APP_URL` | `https://tryscout.website` (no trailing slash) |
   | `BETTER_AUTH_URL` | `https://tryscout.website` |
   | `BETTER_AUTH_SECRET` | a new secret: `openssl rand -base64 32` |
   | `DATABASE_URL` | the production pooled URL from step 1 |
   | `ADMIN_EMAILS` | your own address(es), comma separated |
   | `POLAR_*` | from step 3 |
   | `EMAIL_FROM` | an address on the domain verified in step 4 |
   | `SENTRY_AUTH_TOKEN` | a Sentry org token, so source maps upload |

   `NEXT_PUBLIC_APP_URL` is built into the pages: after changing it,
   redeploy. Every canonical tag, share image, sitemap entry, report and
   proposal link comes from it.
5. Deploy: push to `main`, or **Deploys → Trigger deploy** in the
   dashboard. The app checks every variable when it starts and names any
   that is missing or invalid, so a typo shows up in the build or function
   logs straight away.

Netlify ends any request after 60 seconds, and that limit cannot be raised.
Scout is built around it: every slow call (Context.dev, PageSpeed, Gemini)
runs as its own Inngest step with a 45 second timeout, and the search
progress stream closes at 50 seconds and reconnects.

## 3. Switch Polar to production

Polar production is a separate account from the sandbox, with its own
organization, products, token and webhook. Nothing carries over.

1. At polar.sh, create the organization and finish its account review and
   payout setup; Polar cannot take live payments before that.
2. **Token.** In **Settings → Developers**, create an organization access
   token with read and write access to products, checkouts, customer
   sessions and orders. This is the production `POLAR_ACCESS_TOKEN`.
3. **Products.** `pnpm polar:products` writes product ids into
   `.env.local`, so keep a copy of your sandbox file first:
   ```bash
   cp .env.local .env.sandbox.local
   POLAR_SERVER=production POLAR_ACCESS_TOKEN=polar_oat_… pnpm polar:products
   ```
   It creates Starter ($29 once), Pro ($49 a month), Pro yearly ($390 a
   year), Agency ($149 once) and Top up ($19 once) from
   `src/config/plans.ts`, and is safe to run again. Copy the five
   `POLAR_PRODUCT_*` values it wrote into Netlify, then
   `mv .env.sandbox.local .env.local` to go back to the sandbox locally.
4. **Webhook.** In **Settings → Webhooks**, add an endpoint:
   - URL: `https://tryscout.website/api/webhooks/polar`
   - Format: **Raw**
   - Events: `order.paid`, `order.refunded`, `subscription.created`,
     `subscription.updated`, `subscription.active`, `subscription.canceled`,
     `subscription.uncanceled`, `subscription.revoked`,
     `subscription.past_due`, `subscription.cycled`, `dispute.created`,
     `dispute.updated`

   Its secret is the production `POLAR_WEBHOOK_SECRET`.
5. On Netlify set `POLAR_SERVER=production`, the token, the secret and the
   five product ids, then redeploy.

## 3b. Creem (live billing)

Creem replaced Polar as merchant of record on 25 Dec 2026
(`PAYMENTS_PROVIDER=creem`). Polar's steps above stay for going back.

1. **Products.** One per plan in Creem (live mode), priced as in
   `src/config/plans.ts`: Starter $29 one time, Pro $49 every month, Pro
   $390 every year, Agency $149 one time, Top up $19 one time.
2. **Keys on Netlify**, typed in hidden so nothing shows on screen. Run each
   line, paste the value when asked, press Enter:
   ```bash
   read -s "V?CREEM_API_KEY: " && echo && netlify env:set CREEM_API_KEY "$V" --context production --secret; unset V
   read -s "V?CREEM_PRODUCT_STARTER: " && echo && netlify env:set CREEM_PRODUCT_STARTER "$V" --context production; unset V
   read -s "V?CREEM_PRODUCT_PRO_MONTHLY: " && echo && netlify env:set CREEM_PRODUCT_PRO_MONTHLY "$V" --context production; unset V
   read -s "V?CREEM_PRODUCT_PRO_YEARLY: " && echo && netlify env:set CREEM_PRODUCT_PRO_YEARLY "$V" --context production; unset V
   read -s "V?CREEM_PRODUCT_AGENCY: " && echo && netlify env:set CREEM_PRODUCT_AGENCY "$V" --context production; unset V
   read -s "V?CREEM_PRODUCT_TOPUP: " && echo && netlify env:set CREEM_PRODUCT_TOPUP "$V" --context production; unset V
   ```
3. **Webhook.** In Creem: Developers, Webhooks, add an endpoint:
   - URL: `https://tryscout.website/api/webhooks/creem`
   - Events: `checkout.completed`, `subscription.active`, `subscription.paid`,
     `subscription.scheduled_cancel`, `subscription.canceled`,
     `subscription.expired`, `subscription.past_due`, `subscription.unpaid`,
     `subscription.paused`, `subscription.trialing`, `subscription.update`,
     `refund.created`, `dispute.created`

   Then store its secret the same way:
   ```bash
   read -s "V?CREEM_WEBHOOK_SECRET: " && echo && netlify env:set CREEM_WEBHOOK_SECRET "$V" --context production --secret; unset V
   ```
4. **Redeploy** so the new values apply:
   `netlify api createSiteBuild --data '{"site_id":"e7718edb-ca14-4427-8ff9-18f149a8754e"}'`
5. **Check.** Billing shows the plans with "Pay securely with Creem"; a
   purchase returns to `/app/billing`, the welcome opens once the webhook
   lands, and `/admin` lists the order with its estimated Creem fee. An
   unsigned POST to the webhook answers 403.

## 4. Verify the Resend domain

Magic links, report-opened alerts, deal reminders and invites are sent by
Resend from `EMAIL_FROM`. Until its domain is verified, Resend only
delivers to your own address.

1. In Resend, **Domains → Add domain**: `tryscout.website` (or a
   subdomain such as `mail.tryscout.website`), region EU.
2. Add the DKIM, SPF (MX and TXT) and DMARC records Resend shows to your
   DNS, then press **Verify**. It usually takes a few minutes.
3. Set `EMAIL_FROM` to an address on that domain, such as
   `Scout <hello@tryscout.website>`, and `RESEND_API_KEY` to a key with
   sending access.

## 5. Update Google sign in

In Google Cloud, **APIs & Services → Credentials**, open Scout's OAuth
client:

1. **Authorized JavaScript origins:** add `https://tryscout.website`.
2. **Authorized redirect URIs:** add
   `https://tryscout.website/api/auth/callback/google`.
3. On the **OAuth consent screen**, add `tryscout.website` to the
   authorized domains, set the privacy and terms links to
   `https://tryscout.website/privacy` and `https://tryscout.website/terms`,
   and publish the app (switch it from Testing to In production) so anyone
   can sign in.

Keep the localhost entries for development.

**GitHub sign in.** OAuth apps take one callback URL, so make a production
one: GitHub **Settings → Developer settings → OAuth Apps → New OAuth App**,
homepage `https://tryscout.website`, callback
`https://tryscout.website/api/auth/callback/github`. On Netlify, set
`GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` (Production) to its id and a new
secret. Leave both empty to hide the button.

**Sign in with Apple (when you are ready).** In Apple Developer, make a
Services ID with Sign in with Apple, domain `tryscout.website` and return URL
`https://tryscout.website/api/auth/callback/apple`. Make a key for Sign in
with Apple and use it to sign a client secret JWT. On Netlify set
`APPLE_CLIENT_ID` (the Services ID), `APPLE_CLIENT_SECRET` (the JWT) and
`AUTH_APPLE_ENABLED=true`, then redeploy. The JWT lasts six months at most.

## 6. Turnstile

In Cloudflare, **Turnstile**, open the Scout widget and add
`tryscout.website` to its hostnames. Production uses the real site key
and secret (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`), never
the always-pass test keys. Scout checks that each token was issued for your
domain and for the sign in action.

## 7. Sync Inngest

Searches, scans and report previews run as Inngest functions, and two
schedules run there too: Pro yearly credits (hourly, at :20) and deal
reminders (hourly, at :05). On Netlify, Inngest is required: the in-app
fallback cannot finish a full scan inside the 60 second request limit, and
without a sync the schedules never run.

1. Copy `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` from the Inngest
   dashboard (Production environment, **Manage → Keys**) into Netlify, then
   redeploy.
2. In Inngest **Apps → Sync new app**, enter
   `https://tryscout.website/api/inngest`. After a deploy that adds or
   changes a function, resync from the app's page (**Resync**), or run
   `curl -X PUT https://tryscout.website/api/inngest`.
3. In Inngest, check the app shows five functions: `run-search`,
   `run-scan`, `generate-report-preview`, `grant-yearly-credits` and
   `send-deal-reminders`.

## 8. Rerun the product screenshots

The marketing pages show real screenshots of the samples workspace
(`public/product`), and links in them show the domain. Retake them so they
show `tryscout.website` instead of localhost. This runs against your
development database, where the samples workspace lives; nothing touches
production.

1. Rewrite the samples' outreach drafts so their report links use the real
   domain (a few Gemini calls):
   ```bash
   NEXT_PUBLIC_APP_URL=https://tryscout.website pnpm samples:drafts
   ```
2. Build and start a local server that presents the real domain:
   ```bash
   NEXT_PUBLIC_APP_URL=https://tryscout.website pnpm build
   NEXT_PUBLIC_APP_URL=https://tryscout.website pnpm start --port 3300
   ```
3. In a second terminal, take the screenshots. The second argument tells
   the script to load stored images from the local server:
   ```bash
   pnpm product:screenshots http://localhost:3300 https://tryscout.website
   ```
4. Look through `public/product/*.webp` (light and dark), commit them with
   the updated `src/content/samples`, push, and let Netlify deploy. Rebuild
   normally (`pnpm build`) before using the local server again.

## 9. The other services

- **R2 (files).** Production should keep screenshots and previews in R2,
  not Postgres. Create a bucket (for example `scout-files`), connect a
  custom domain such as `files.tryscout.website` under **Settings →
  Public access**, and create an API token with Object Read & Write on that
  bucket. Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
  `R2_BUCKET` and `R2_PUBLIC_URL` (`https://files.tryscout.website`).
- **Sentry.** Set `SENTRY_DSN` from the `scout` project and
  `SENTRY_AUTH_TOKEN` (an organization token) so builds upload source maps.
- **PostHog.** Set `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST`
  (`https://eu.i.posthog.com` for an EU project). Events go through
  `/ingest` on your domain.
- **Context.dev, PageSpeed and Gemini.** The same keys as development work
  (`CONTEXT_DEV_API_KEY`, `PAGESPEED_API_KEY`, `AI_API_KEY`, `AI_MODEL`).
  Check each account's spending limit; every call is recorded in
  `usage_costs` and shows on `/admin`.

## 10. Final smoke test

Do this on `https://tryscout.website` in a private window, with a real
inbox you have not used on Scout before. Tick every line.

**Site**
- [ ] Home, `/pricing`, `/examples` and `/help` load; the theme toggle works.
- [ ] Prices on `/pricing` match the products in Polar.
- [ ] `/sitemap.xml` and `/robots.txt` list `https://tryscout.website`
      URLs, and a shared link to the home page shows its preview image.
- [ ] `pnpm lighthouse https://tryscout.website` scores 95 or more on every
      page.

**Sign up and the free trial**
- [ ] Sign in with email: the magic link arrives from `EMAIL_FROM`, not
      spam, and opens onboarding.
- [ ] Sign in with Google works with a second account.
- [ ] Sign in with GitHub works with a third account. Then, signed in with
      email, **Settings → Profile → Connect GitHub** adds it, and
      **Disconnect** removes it.
- [ ] A `mailinator.com` address is refused.
- [ ] Onboarding lands on a first search, and the top bar shows 5 credits.

**The product**
- [ ] The search finishes and lists businesses. In Inngest, the run shows
      under `run-search`.
- [ ] Scanning a lead fills in its score, issues and screenshots (images
      load from `R2_PUBLIC_URL`).
- [ ] **Create report**, then open the link in another browser: the report
      shows the prospect's colors and the redesign preview. Within a minute
      the owner gets the "report opened" email.
- [ ] **Write emails** produces three tones, two follow ups and five
      subjects, with the real report link.
- [ ] Add the lead to the pipeline and drag it to Contacted.

**Money**
- [ ] Buy Starter with a real card. The billing page shows "Payment
      complete" and 105 credits; the order and its invoice appear in
      payment history.
- [ ] In Polar, refund that order in full. Within a minute the credits drop
      back and the plan returns to the free trial.
- [ ] `/admin` shows the order with its refund, API costs and net profit;
      **Export CSV** downloads it without names or emails. Someone not in
      `ADMIN_EMAILS` gets a 404 at `/admin`.

**Monitoring**
- [ ] Sentry receives a test error (visit a page, then trigger one from the
      Sentry project's verify step) with readable stack traces.
- [ ] PostHog shows the visit and the sign up.
- [ ] Netlify's function logs (**Logs → Functions**) show no errors for the
      steps above.

### Results, 24 Dec 2026 (Polar sandbox)

Checked on `https://tryscout.website`, deploy `f821f8c`.

**Passed**
- Every public page returns 200: home, `/how-it-works`, `/pricing`,
  `/features`, `/examples`, `/for/web-designers`, `/blog`, `/changelog`,
  `/help` and its articles, `/privacy`, `/terms`, `/refund-policy`,
  `/login`, `/signup`, `/offline`. An unknown page returns 404.
- `/sitemap.xml` lists 23 `https://tryscout.website` URLs; `robots.txt`,
  the web manifest, the service worker, the favicon, the share images and
  the Apple icon load.
- `/overview` and `/admin` send signed out visitors to sign in (307).
- HTTPS: a Let's Encrypt certificate for `tryscout.website`; `www`
  redirects to it (301).
- Inngest is synced at `/api/inngest`.
- Resend shows `tryscout.website` as verified.
- Google sign in: two accounts signed up.
- Search: "Restaurants in Lagos, Nigeria" finished with 48 businesses.
- Scan: 3 scans finished with scores, issues, screenshots and brand
  colors; 18 contacts found; 3 reports with their redesign previews; a
  public report opens signed out.
- Pipeline: 2 deals.
- Notifications: "Payment received" and "Scan finished" arrived in the
  bell.
- Checkout: two sandbox Starter orders. Each `order.paid` webhook worked
  on the first try, granted 100 credits through the ledger, and its invoice
  generates. An unsigned webhook is refused (403).

**Found**
- When a lead's site can't be reached, the scan fails but the lead's
  credit stays spent (`apapapark.com`).
- The "Powered by Netlify" badge can't be turned off on the free plan.

**Still to tick by hand**
- GitHub sign in, email sign in (the magic link from Resend), templates
  (copy, open in email app, WhatsApp), the outreach log, push
  notifications, the help panel and the tour.
- The purchase welcome window and email (shipped after the two orders
  above): buy a sandbox top up to see them.
- Sentry and PostHog: not set up yet, so not tested.
