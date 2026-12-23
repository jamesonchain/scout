# Scout

Scout helps freelancers and small agencies find local businesses with weak
websites, audit them in seconds, send a branded report and close the deal.

**Stack:** Next.js (App Router, server actions) · TypeScript strict ·
Tailwind CSS v4 · shadcn/ui on Radix · Drizzle ORM on Postgres (Neon) ·
Better Auth · Inngest · Cloudflare R2 · Resend · Polar · Google Gemini ·
PostHog · Sentry · Vitest · Playwright. Deploys to Netlify.

Product and engineering decisions are logged in [DECISIONS.md](DECISIONS.md).

Going live: follow [LAUNCH.md](LAUNCH.md) to deploy on your domain and switch
every service to production.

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
set; "Sign in with GitHub" shows once `GITHUB_CLIENT_ID` and
`GITHUB_CLIENT_SECRET` are set. `.env.local` is git-ignored; never commit it.

## Notifications

The bell in the top bar lists scan results, opened reports, replies,
accepted proposals, payments, low credits and due next steps. Each person
chooses in app, push and email per event in Settings → Notifications.

Web push needs a VAPID key pair. Generate one with
`pnpm dlx web-push generate-vapid-keys` and set `VAPID_PUBLIC_KEY`,
`VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (`mailto:` plus the support
address). Without them push stays off and the settings page says so. Push
works on localhost; on an iPhone it needs Scout added to the Home Screen.

## Discovery

A search takes a niche, a location and a radius, and keeps businesses that
list their own website:

1. **Geocode** the location with OpenStreetMap Nominatim (free).
2. **Google Maps listings** through the Context.dev `google-maps` parser
   (1 credit, up to about 200 places).
3. **Web search** through Context.dev for business sites Maps missed
   (2 credits, skipped when Maps already fills every slot).
4. **OpenStreetMap Overpass** when Context.dev is missing or Maps finds
   fewer than 10 businesses (free, best effort).

Results are limited to the radius, deduplicated by registrable domain,
saved to the shared `businesses` cache and linked to the workspace as leads.
Each paid call is written to `usage_costs`. Unit tests replay recorded
responses from `src/server/discovery/__fixtures__`; no test calls a provider.

## Website scans

Scanning a lead audits its website and gives it an Opportunity Score from 0
to 100 (higher means a weaker site, so a better lead):

1. **Context.dev** renders the home page: HTML, a markdown copy and a
   desktop screenshot (1 credit), a mobile screenshot (1 credit) and brand
   data such as logo, colors, fonts and socials (10 credits, reused for 90
   days).
2. **PageSpeed Insights** runs Lighthouse on mobile and desktop (free; set
   `PAGESPEED_API_KEY` for a higher quota).
3. **Scout's own checks** confirm HTTPS and the http→https redirect, and
   test up to 20 of the page's own links.

The scoring engine in `src/server/scan/scoring` is pure TypeScript. It
scores nine categories (speed, mobile, SEO, accessibility, security, broken
links, design age, conversion paths, trust) and lists issues with a
severity and a plain English fix. A domain's scan is shared by every
workspace for 14 days.

Screenshots and page copies go to Cloudflare R2 when all `R2_*` variables
are set, and to a Postgres table served from `/api/files` otherwise. Use R2
in production.

## Leads

Every business a search finds becomes a lead. The **Leads** page (`g l`) is
a table with search, filters (scan state, Opportunity Score, category,
search), sorting, column visibility, saved views, bulk scan and CSV export.
A lead's page shows its screenshots, score ring and category bars, issues
with fixes, brand kit, contacts found, notes and activity.

A lead's first scan uses 1 credit from the workspace balance; opening a lead
starts it. Later scans of the same lead are free.

## Audit reports

On a scanned lead, **Create report** makes a public page at `/r/<slug>`
themed in the prospect's logo and colors: website health, category scores,
screenshots, the top issues with fixes, a redesign preview with a before and
after slider, and your call to action (name, photo and booking link from
**Settings → Branding**). The link is copied for you; **PDF** downloads the
same report.

The redesign preview needs `AI_API_KEY`: Gemini writes the hero and services
copy from the prospect's real site text, then Scout draws it as an image.
Without a key the report works and leaves the preview out.

Views are counted when a person opens the link (not bots, link scanners or
your own team). The first view emails you so you can follow up.

## Outreach

**Write emails** on a scanned lead drafts a first email in three tones
(friendly, direct, expert), two follow ups and five subject lines. Each
names the site's real issues and links its audit report (made for you if
it doesn't exist yet). Pick a tone and subject, edit in place, then copy
the email or open it in your own mail app. Scout never sends email to
prospects. Writing needs `AI_API_KEY`; see `/help/cold-email` for the rules
on cold email.

## Pipeline and proposals

`/pipeline` is a board with seven stages: New, Contacted, Replied, Meeting,
Proposal, Won and Lost. Add a lead from its profile; opening an outreach
email in your mail app moves it to Contacted for you. Drag deals with the
mouse, or focus a card and press Space, the arrow keys and Space again.
Click a card to set its value, next step and date. Scout emails you on the
day a next step is due (hourly Inngest job, one digest per person).

On Pro and Agency, **Create proposal** in a deal starts a proposal from
your service's usual scope. Set prices, timeline and terms, then **Send**:
the link `/p/<slug>` goes live and the deal moves to Proposal. When the
client accepts there, the deal moves to Won with the proposal total as its
value, which is the revenue the overview reports, and you get an email.

## Billing and credits

Payments go through [Polar](https://polar.sh), the merchant of record,
behind a `PaymentProvider` interface (`src/server/payments`). Polar runs in
the sandbox until `POLAR_SERVER=production`.

1. Put a Polar organization access token in `POLAR_ACCESS_TOKEN`.
2. Run `pnpm polar:products`. It creates Starter, Pro monthly, Pro yearly,
   Agency and Top up at Polar and writes their ids into `.env.local`.
   Running it again reuses them.
3. In Polar, add a webhook endpoint for `https://<your app>/api/webhooks/polar`
   in Raw format with the events `order.paid`, `order.refunded`,
   `subscription.created`, `subscription.updated`, `subscription.active`,
   `subscription.canceled`, `subscription.uncanceled`,
   `subscription.revoked`, `subscription.past_due`, `subscription.cycled`,
   `dispute.created` and `dispute.updated`. Put its secret in
   `POLAR_WEBHOOK_SECRET`.

Buying from **Settings, Billing** opens Polar's checkout. Credits arrive
only by webhook, once the payment clears. Every webhook is signature
checked and stored by its id first, so a retried delivery never grants
twice. Refunds and lost chargebacks take back the matching share of
credits, never below zero, and a full refund ends the plan. Pro yearly
gets its 400 leads each month from an hourly job.

**White label**, on Pro and Agency, is in **Settings, Branding**: your
logo and color replace Scout on reports and proposals. Branding always
follows the current plan.

## Marketing site

The public site lives in `src/app/(site)`: home, pricing, features, sample
reports, pages for each audience, the blog, changelog, help center and the
legal pages. Its content is in `src/content`, and every price comes from
`src/config/plans.ts`, the same config the app and Polar use.

- **Blog posts** are MDX files in `src/content/blog`, listed in
  `src/content/blog/posts.ts`.
- **Sample reports** are real Scout output kept in the repo. To add one, run
  `pnpm samples:capture` (a real search, scan and report in the samples
  workspace), then `pnpm samples:drafts` for its outreach drafts.
- **Product screenshots** in `public/product` come from
  `pnpm product:screenshots <url>`, which signs in to the samples workspace
  and captures the real app in light and dark. Point it at a server whose
  `NEXT_PUBLIC_APP_URL` is its own address, and run it again after moving to
  the real domain.
- **Absolute URLs** (canonical tags, share images, sitemap, robots, schema
  markup) all come from `NEXT_PUBLIC_APP_URL`, so the domain switch is one
  variable.
- **Lighthouse:** build, start, then `pnpm lighthouse http://localhost:3000`
  audits every marketing page on mobile and desktop and fails under 95.

## Admin and profit records

`/admin` is for the people in `ADMIN_EMAILS` (comma separated, verified
addresses only); everyone else gets the normal 404.

- **Profit** lists every paid order in a date window (the contest window,
  from 20 Dec 2026, by default) with gross amount, refunds, chargebacks and
  processing fees, then API costs from `usage_costs` and costs entered by
  hand, and the net profit. Fees are estimated at Polar's 4% + 40¢.
- **Export CSV** downloads the same report: orders, costs and a summary,
  with no customer names or emails.
- **Costs** is where ads, marketing, tools and hosting paid outside the app
  are entered, so net profit is complete.
- **Funnel** shows how many people who signed up in the window onboarded,
  searched, unlocked a lead, made a report, had it opened and paid.

## Abuse protection

- **Turnstile** guards sign in, which is also sign up and the free trial,
  once `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are set.
  Add your domain to the widget's hostnames in Cloudflare.
- **Rate limits** are counted in Postgres (`rate_limit_buckets`) and shared
  by every server instance. The rules are in `src/config/rate-limits.ts`.
- **One free trial per inbox:** `trial_claims` remembers each normalized
  email, and throwaway inbox domains (`src/config/disposable-domains.ts`)
  cannot sign up.

## Background jobs

Discovery searches and website scans run as [Inngest](https://www.inngest.com) functions served
at `/api/inngest`. Each provider call is its own step, so a retry resumes
where a run stopped and never pays twice.

- **Locally:** run `pnpm dev:inngest` next to `pnpm dev`. The Dev Server UI is
  at http://localhost:8288. Without it, searches still run inside the app
  after the request finishes, so you can skip it while working on the UI.
  Both functions share a limit of 2 Context.dev calls at a time, the most
  the account allows before billing at double rate.
- **Production:** set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` on
  Netlify, then sync `https://tryscout.website/api/inngest` in the Inngest
  dashboard (see [LAUNCH.md](LAUNCH.md)). A search that waits in the queue for
  more than 45 seconds is run by the app instead, but Netlify stops every
  request at 60 seconds, so that fallback is a safety net, not a substitute:
  production needs a working sync.

## Google sign in

In Google Cloud Console → APIs & Services → Credentials, create an OAuth client
of type **Web application** and add these authorized redirect URIs:

```
http://localhost:3000/api/auth/callback/google
https://YOUR_DOMAIN/api/auth/callback/google
```

`BETTER_AUTH_URL` must match the origin you sign in from, or Google returns
`redirect_uri_mismatch`. In development, magic links are also printed to the
terminal running `pnpm dev`.

## GitHub sign in

On GitHub, **Settings → Developer settings → OAuth Apps → New OAuth App**.
An OAuth app allows one callback URL, so make one for development and one
for production:

```
http://localhost:3000/api/auth/callback/github
https://YOUR_DOMAIN/api/auth/callback/github
```

Put its client id and a new client secret in `GITHUB_CLIENT_ID` and
`GITHUB_CLIENT_SECRET`. Scout asks for the `user:email` scope only and signs
in with the account's primary verified email. If that email already has a
Scout account, GitHub is added to it. People connect or disconnect GitHub in
**Settings → Profile → Sign in methods**; Scout never lets them remove the
last way in.

## Sign in with Apple

Off until `AUTH_APPLE_ENABLED=true` and `APPLE_CLIENT_ID` (the Services ID)
and `APPLE_CLIENT_SECRET` (a client secret JWT signed with your Apple key) are
set. Add `https://YOUR_DOMAIN/api/auth/callback/apple` as the return URL on
the Services ID. The client secret expires after at most six months, so set
a reminder to make a new one.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `⌘K` / `Ctrl K` | Open the command menu |
| `⌘B` / `Ctrl B` | Collapse or expand the sidebar |
| `g` then `o` | Go to Overview |
| `g` then `s` | Go to Searches |
| `g` then `,` | Go to Settings |

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm typecheck` | TypeScript, no emit |
| `pnpm lint` | ESLint |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:e2e` | Playwright tests against a production build on the local test database |
| `pnpm db:test:up` | Start the test Postgres in Docker |
| `pnpm db:test:prepare` | Apply migrations and plans to the test database |
| `pnpm db:generate` | Generate a migration from schema changes |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` | Upsert reference data (plans) |
| `pnpm polar:products` | Create the Polar products and write their ids to `.env.local` |
| `pnpm samples:capture` | Make a new sample report from a real search |
| `pnpm samples:drafts` | Add real outreach drafts to the sample reports |
| `pnpm product:screenshots [url]` | Capture the product screenshots used on the marketing site |
| `pnpm lighthouse [url]` | Lighthouse on every marketing page, mobile and desktop |
| `pnpm db:studio` | Browse the database |

Run `pnpm exec playwright install chromium` once before the first e2e run.

End-to-end tests never touch Neon. They need Docker running: Playwright
starts the Postgres in `docker-compose.yml`, applies every migration to it,
and serves the production build connected to `DATABASE_URL_TEST`. The test
scripts refuse any `DATABASE_URL_TEST` that is not on this machine. Set
`E2E_SKIP_BUILD=1` to reuse the last build.

The e2e server also runs offline (`SCOUT_E2E_OFFLINE=1`, which only works
with a local database): jobs run inline, discovery and scans answer from the
recorded fixtures in `src/server/*/__fixtures__`, AI writes fixed copy, and
checkout goes straight back to the app, where tests pay with signed
webhooks. No test reaches Inngest, Context.dev, Gemini, Polar, R2, Resend or
Cloudflare.

## Project layout

```
drizzle/              SQL migrations generated by drizzle-kit
e2e/                  Playwright tests
scripts/              One-off scripts (seed)
src/app/              Routes (App Router)
src/components/ui/    shadcn/ui primitives, themed for Scout
src/components/       Layout, states (empty, error, loading), brand, scores
src/config/           Site config and plan pricing
src/db/schema/        Drizzle schema, one file per table
src/lib/              Helpers (ids, scores, analytics)
src/env.ts            Zod-validated environment
```
