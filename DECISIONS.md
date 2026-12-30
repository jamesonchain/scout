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

## 2026-12-22 — Stage 2 auth, workspaces and onboarding

- **Auth tables.** Better Auth uses our `users` table plus new `sessions`,
  `accounts` and `verifications` tables mapped through the Drizzle adapter's
  `schema` option. Magic link tokens are stored hashed and expire in 15 minutes.
- **Sessions.** 30 day sessions refreshed daily, with a 5 minute cookie cache.
  Because the cache can be stale, fields that change mid-session
  (`onboarding_completed_at`, `last_workspace_id`) are read fresh from the
  database in `requireWorkspace`.
- **Workspace provisioning.** A Better Auth `user.create.after` hook creates the
  workspace, owner membership, the seven pipeline stages and 5 trial credits in
  one transaction. If the hook fails, `getCurrentWorkspace` provisions lazily
  on the next visit, so sign up never strands a user.
- **Route protection.** `src/proxy.ts` (Next 16's renamed middleware) only
  checks for a session cookie and redirects to `/login?next=…`. Every protected
  page validates the session on the server. `/login` itself never redirects in
  the proxy, which avoids loops on stale cookies.
- **Cache Components.** Session reads sit inside `<Suspense>` boundaries with
  skeleton fallbacks, as Cache Components requires. Layout chrome prerenders.
- **Onboarding.** Answers are saved on the workspace. Finishing onboarding
  creates the first search (queued) and opens it. Discovery runs it in Stage 4.
- **Invites.** Pending invites are `members` rows with status `invited`, a
  32 character token and a 7 day expiry. They hold a seat, so a workspace can't
  over-invite. Accepting requires the invited email, makes the workspace
  current and skips onboarding. Seat limits come from the plan (trial 1,
  Agency 3).
- **Trusted origins.** Only `NEXT_PUBLIC_APP_URL` may call auth endpoints.
  Requests from other origins get 403.

## 2026-12-22 — Stage 3 app shell

- **Streamed shell.** The app layout reads the session inside `<Suspense>`, so
  the sidebar and top bar stream in behind a skeleton. A side effect: pages
  inside the shell that call `notFound()` render the 404 page with status 200,
  because the status is sent before the page streams. Crawlers never see these
  signed-in pages, so this is acceptable.
- **Navigation shows shipped areas only.** The sidebar lists Overview,
  Searches and Settings. Leads, Pipeline and Reports are added in the stage that
  builds them, so there are no dead links or placeholder pages.
- **Credits meter.** Shows the ledger balance against everything granted, in
  Geist Mono. It turns amber under 20% left or at 2 credits or fewer, and red at
  zero. The balance comes from
  the ledger sum, never a cached counter.
- **Keyboard.** Cmd/Ctrl K opens the command menu. Two-key "go" shortcuts
  (`g o`, `g s`, `g ,`) navigate and are ignored while typing in a field. The
  sidebar toggles with Cmd/Ctrl B and remembers its state in a cookie.
- **Activity chart.** Two grouped queries over the last 30 days: searches, and
  lead events by type (leads added, audits, report views). Both are bucketed by
  UTC day and zero filled in TypeScript. With no activity the chart is replaced by an empty state.
- **Lazy provisioning is serialized.** If the sign up hook failed, the first
  visit creates the workspace. Parallel first requests take a per-user Postgres
  advisory lock and re-check, so they share one workspace instead of racing on
  the slug.
- **E2E auth.** Signed-in Playwright tests use Better Auth `testUtils` in a
  test-only auth instance to create a user and session cookie directly. Test
  users live on the `e2e.scout.test` domain and teardown deletes them and their
  workspaces. The app itself never loads `testUtils`.
- **Hosting region.** The Neon database is in AWS eu-central-1 (Frankfurt), so
  Vercel functions should run in `fra1` next to it. From far away each query
  costs about 165 ms, and a shell render makes several in sequence.

## 2026-12-22 — Stage 4 discovery engine

- **Listing parser over Yelp.** Context.dev has Google Maps and Yelp listing
  parsers. Yelp results carry no website, and Scout audits websites, so the
  Google Maps parser is the primary source. One call returns up to about 200
  places for 1 credit.
- **Web search is a gap filler.** Context.dev web search mostly returns
  directories and "10 best" roundups. Results on known directory and social
  domains, and titles that read as roundups, are dropped. Business names come
  from the title segment that matches the domain, otherwise the last segment
  that is not a tagline, otherwise the domain. The search is skipped when
  Maps already fills all 100 result slots, which saves 2 credits.
- **OpenStreetMap is the fallback.** Overpass runs when Context.dev is not
  configured or Maps finds fewer than 10 businesses in range. OSM coverage of
  business websites is thin (3 plumbers in Austin) and public Overpass
  instances are often overloaded, so three endpoints are tried in order and a
  failure only adds a warning.
- **Geocoding with Nominatim.** One free call per search, with a descriptive
  User-Agent as its usage policy requires. The radius filter uses great
  circle distance with a 10% tolerance for approximate listing coordinates.
- **Dedupe by registrable domain.** `tldts` reduces websites to their
  registrable domain (`smith-plumbing.co.uk`). Per domain the Maps record wins,
  then the location nearest the search center for multi location brands, and
  empty fields are filled from the other sources. 100 results per search,
  nearest first.
- **Global cache plus search_results.** Businesses are upserted into the
  shared cache by domain: fresh values win, gaps keep old values, and only a
  Maps record can rename a business. Leads are created once per workspace; a
  new `search_results` table links each search to every lead it found, so
  re-running a search shows its full list without duplicating leads.
- **Discovery is free to the user.** Finding businesses does not spend lead
  credits; auditing a lead does (Stage 6). To bound provider spend a workspace
  can run 3 searches at once and 30 per day.
- **Costs.** Context.dev reports the credits each call used; Scout records
  them in `usage_costs` at $2 per 1,000 credits (pay as you go and overage).
  Nominatim and Overpass are free and not recorded.
- **Inngest with an in-app safety net.** Searches run as an Inngest function
  with one step per provider call, idempotent by search id, 2 at a time per
  workspace. Starting a search is an atomic claim from `queued`, so only one
  runner ever does the work. If sending the event fails, the search runs in
  the app with `after()`. If it sits in the queue for 45 seconds (Inngest not
  synced or backed up), viewing it claims it and runs it in the app.
- **Progress over server sent events.** The job writes progress to the
  `searches` row (it only moves forward). `/api/searches/[id]/events` polls
  that row once a second and streams changes, then the page refreshes to
  render results on the server. This needs no Inngest Realtime tokens and
  works the same for the inline fallback.
- **Recorded fixtures.** Real responses for Austin plumbers (Nominatim, Maps,
  web search, Overpass) were recorded once and trimmed. Unit tests replay
  them through stubbed fetch and SDK clients. E2E tests seed searches in the
  database instead of starting real ones.

## Stage 5: Scan engine and scoring

- **One scrape, one mobile shot, one brand lookup.** A scan asks Context.dev
  for the rendered HTML, markdown and a 1440×900 desktop screenshot in one
  call (1 credit), a 390×844 mobile screenshot (1 credit), and the brand
  (10 credits). Cookie banners and popups are dismissed so screenshots show
  the real page. The brand lookup is skipped when the business has a brand
  kit from the last 90 days.
- **Context.dev calls run one at a time.** The account allows 2 concurrent
  requests; a third is billed in burst mode at double rate (seen live: a
  brand lookup cost 20 credits instead of 10). Each scan makes its calls in
  sequence, and the scan and search Inngest functions share one
  environment-wide concurrency key capped at 2. Bulk scans of 50 leads take
  a while as a result; raising the Context.dev plan's concurrency is how to
  scale it.
- **PageSpeed Insights is free and runs alongside.** Mobile with
  performance, accessibility, best practices and SEO; desktop with
  performance only. It is not a paid call, so it is not recorded in
  usage_costs. Lighthouse failures retry once, then the scan continues
  without them.
- **Graceful degradation.** If Context.dev is not configured or cannot
  render the page, Scout downloads the raw HTML itself (3 MB cap). If no
  HTML is available, PageSpeed alone scores speed, mobile, SEO and
  accessibility. A scan fails only when nothing loads at all.
- **Direct fetches only reach public addresses.** Business websites come
  from third-party listings, so before Scout itself fetches a site (raw
  HTML, the HTTPS check, link checks) it resolves the host and refuses
  private, loopback and link-local addresses.
- **Scoring is pure and explainable.** Nine categories score quality 0–100:
  speed (Lighthouse, 70% mobile and 30% desktop), mobile, SEO and
  accessibility (Lighthouse averaged with Scout's own rules), and security,
  broken links, design age, conversion paths and trust (rule penalties:
  critical 50, high 30, medium 15, low 5, with a critical issue capping its
  category at 20). Weights: speed 20, mobile 15, SEO 15, conversion 15,
  design 10, trust 10, accessibility 5, security 5, links 5. Categories
  without data drop out and the rest are rescaled.
- **Opportunity Score curve.** Opportunity = 100 × (1 − quality/100)^0.6. A
  straight 100 − quality bunched real sites together (a tidy site with an
  18-second mobile load scored 12); the curve spreads mid-quality sites
  across the warm band while a near-perfect site still scores near 0.
- **No double reporting.** A missing viewport is one critical mobile issue;
  design age loses points for it without a second issue.
- **Shared 14-day cache by domain.** Scans are global like businesses. A
  lead points at the latest scan of its domain; a completed scan younger
  than 14 days is reused instantly across workspaces, one in progress is
  joined, and a partial unique index allows only one active scan per domain.
  A scan stuck for 15 minutes is retired and replaced.
- **Storage: R2, with a Postgres fallback.** Screenshots and page copies go
  to Cloudflare R2 when all R2_* variables are set. Until then they are kept
  in a `stored_files` table and served from `/api/files/…`, so scans work in
  development without R2. Production should set R2: Postgres is not a good
  home for many megabytes of images.
- **Scan triggers.** `scanLeadsAction` scans one lead or up to 50. Search
  results show each lead's Opportunity Score with a Scan button and a
  "Scan all" action; the lead page (Stage 6) will scan on open, and credits
  are charged there through the ledger.

## Stage 6: Leads table and lead profile

- **A credit unlocks a lead.** A lead's first scan spends 1 credit through
  the ledger (`lead_unlock`, keyed `unlock:<lead id>` so it can never be
  charged twice) and sets `unlocked_at`. Re-scans, cached scans and
  everything else about an unlocked lead are free. A bulk request is all or
  nothing: if the workspace cannot pay for every lead, nothing is charged
  and the message says how many credits it needs. A per-workspace advisory
  lock stops two requests spending the same credit.
- **Credits are spent on value, not on Scout's cost.** A lead whose domain
  was scanned by another workspace in the last 14 days still costs a credit
  to unlock, even though Scout pays nothing for the cached scan.
- **Opening a lead scans it.** As the spec asks, a lead's page starts its
  first scan when opened. The scan starts from the browser after the page
  loads, never during server rendering, so link prefetching cannot spend a
  credit. The leads page says up front that a first scan uses 1 credit.
- **Client-side table.** The table loads up to 2,000 leads and filters and
  sorts in the browser with TanStack Table v9 (sorting, selection and
  column visibility features only, to keep the bundle small). Filtering is a
  pure function shared with CSV export, so the export always matches what
  is on screen.
- **Saved views are shared.** A view stores filters, sorting and hidden
  columns, validated with Zod on write and read (invalid state falls back to
  defaults). Views belong to the workspace, up to 20.
- **CSV export runs in the browser** from the rows already loaded: the
  filtered list or the selection. Cells that start with = + - @ are prefixed
  with an apostrophe so spreadsheets do not run them as formulas; a byte
  order mark keeps names with accents intact in Excel.
- **Contacts found** merge the listing, the website's own tel:, mailto: and
  social links, and the brand profile, without duplicates (phones compare by
  digits). Nothing is guessed or scraped from other sites.
- **Notes** are saved explicitly (button or Cmd/Ctrl Enter) and each save
  adds a timeline event; the UI updates first and rolls back on failure.

## Stage 7: Audit reports and redesign preview

- **One AI interface.** `AiProvider.generateJson` is the only surface the
  app uses; Gemini (official `@google/genai` SDK, Interactions API) is one
  adapter. `generateObject` adds Zod validation, one retry and cost
  recording on top, so a second provider is one new file. Calls use
  `store: false` (prospect content is not kept by Google) and minimal
  thinking (billed at the output rate, not needed for copywriting).
- **AI cost** is recorded per call in usage_costs from the token counts
  the API returns, priced from `src/config/ai.ts` (Gemini 3.5 Flash-Lite:
  $0.30 / $2.50 per 1M input / output tokens). Unknown models fall back to
  a deliberately high price so cost is never silently under-reported. A
  redesign costs about $0.001.
- **Length limits are hints to the model, not reasons to fail.** Gemini
  does not enforce maxLength, so the model sees the strict schema but the
  answer is parsed leniently: long fields are clipped at a word boundary.
  The prompt forbids invented facts (awards, years, prices, reviews); the
  copy may only use the scraped site text.
- **Redesign preview** is drawn with Satori and resvg at 1440×900, the same
  size as the desktop screenshot, so the before and after slider lines up.
  It uses the prospect's logo (fetched with a private address guard on every
  redirect hop), primary brand color (darkened until it passes AA on white)
  and heading font from Google Fonts when available, else Geist.
- **Previews run in the background** (Inngest `generate-report-preview`),
  copy and render as separate steps so a render retry never pays for copy
  again. If Inngest is unreachable it runs after the response; a preview
  still pending after 90 seconds is rescued by the next page view. A failed
  preview never shows to the prospect: the section is simply left out.
- **Reports snapshot the freelancer's call to action** (name, photo,
  booking link) and the plan's watermark when created, so changing settings
  later never alters a link already sent. One report per scan: creating
  again returns the same link; a newer scan offers an updated report.
- **Prospect pages are always light** (`.force-light` scope) whatever the
  visitor's theme, and use the prospect's colors, not Scout's.
- **The prospect sees website health, not the Opportunity Score.** Health is
  the same weighted quality the Opportunity Score is derived from, so the
  two always agree, but "Hot lead" never appears on a prospect's screen.
- **View tracking** is a beacon sent by the page once it is visible, not a
  server render count, so link prefetchers, email security scanners and
  background tabs do not count. Bots (by user agent), the workspace's own
  members and repeat views within 30 minutes (cookie) are ignored. The first
  real view emails whoever created the report, once (claimed atomically).
- **Unknown report links answer 200 with the not found page.** With Cache
  Components the static shell streams before params resolve, so the status
  cannot change; Next adds `noindex` and report pages are `noindex` anyway.
- **PDF** is rendered with React PDF on first download and stored; a new
  preview clears it. Ligatures are off so copied text is exact. SVG logos
  are rasterized with resvg because React PDF cannot draw SVG.
- **Email to `.test` addresses is never sent** (RFC 2606 reserved), so
  test users never cost an email or hurt sender reputation.

## Stage 8: Outreach

- **One AI call writes the whole set**: five subject lines, a first email in
  each tone (friendly, direct, expert) and two follow ups, so all of them
  share the same facts and the cost stays near $0.002 a lead. Recorded in
  `usage_costs` as `ai/outreach_drafts`.
- **Writing emails creates the report first** when the lead has none for its
  latest scan, because every email must link the real audit.
- **The model writes placeholders, Scout fills them.** `{{report_link}}` and
  `{{sender_name}}` are replaced with exact values; if the model leaves one
  out, Scout adds it. Models get URLs and names subtly wrong; this never does.
- **Every draft ends with a fixed opt-out line** added by Scout, not the
  model, so it is always present and always the same.
- **Issues for the pitch are picked in code**, worst first, preferring the
  categories the user's service fixes, one per category, low severity only
  when nothing else was found. The model never sees issues it should not
  lead with.
- **Bodies are never clipped.** A clipped subject line still reads well; a
  clipped email does not. A body far over the limit fails and is retried.
- **Scout never sends outreach.** Drafts are copied or opened with a
  `mailto:` link in the user's own mail app, one prospect at a time. The
  recipient is the business email found on the listing or website.
- **One subject line for the whole thread.** Choosing a subject applies it to
  all three first emails and sets the follow ups to `Re:` it, so follow ups
  thread under whichever tone was sent.
- **Rewriting replaces edits**, after a confirmation, and is limited to five
  times per lead per day to cap AI cost.
- **Edits save optimistically** and roll back with a toast if the save fails.
- **The help center starts with the cold email rules article** (CAN-SPAM,
  CASL, PECR and GDPR, Spam Act, deliverability), linked from every set of
  drafts. It lives in a public `(site)` route group that the marketing site
  will share in Stage 11.

## Stage 9: Pipeline and proposals

- **dnd kit core and sortable** for the board, with the keyboard sensor:
  Space picks a card up, arrows move it, Space drops, Escape cancels; every
  step is announced to screen readers. Enter opens the deal, so Space is
  not also treated as a click.
- **Fractional positions** (`double precision`): a move writes one row, the
  new position halfway between its neighbours. Moves are optimistic and roll
  back with a toast if the server refuses.
- **Won and Lost are stage kinds**, not separate flags. Entering Won sets
  `wonAt`, leaving clears it, so revenue (sum of won deal values with
  `wonAt`) is always what the board shows.
- **Automatic moves only go forward**: opening an email moves a deal to
  Contacted, sending a proposal to Proposal, accepting to Won, and none of
  them ever pull a deal back or out of Won or Lost.
- **Next step dates are calendar days**, stored as noon UTC so the day is
  the same in nearly every timezone. Reminders go out from the start of
  that day (UTC), once per deal; changing the date re-arms the reminder.
  One digest email per person per workspace, hourly via an Inngest cron;
  deals are claimed before sending so overlapping runs never double send.
- **Proposals are Pro and Agency only** (plan features), as the pricing
  says. Prices start empty from a per-service starting scope; the deal
  value, if set, goes on the first item.
- **A proposal link only works once sent.** Sending starts its validity
  window (`validDays`, default 14). Past it the proposal shows as expired
  even before any job updates it.
- **Accepting is a typed name, email and a checkbox**, claimed atomically so
  a double submit accepts once. It sets the deal value to the proposal total
  and moves the deal to Won, and emails the sender with reply-to set to the
  client.
- **Public proposal pages are always light**, use the sender's brand color
  and logo only with white label, and credit Scout otherwise.

## Stage 10: Billing and credits

- **End-to-end tests run on a local Postgres in Docker.** Latency from a laptop
  to Neon swung between 0.2 s and 6 s per query, so full runs timed out at
  random. `docker-compose.yml` runs Postgres 17 on port 54329 with its data in
  memory. Playwright's global setup starts it and applies every migration, and
  the e2e server runs the production build with `DATABASE_URL` set to
  `DATABASE_URL_TEST`. Every test script refuses a non-local URL, and a running
  server is never reused, so a test can never write to Neon. `src/db` uses
  node-postgres for local URLs and the Neon driver otherwise. A full run now
  takes about 15 seconds.
- **Vercel region pinned to fra1.** `vercel.json` sets `regions: ["fra1"]` so
  functions run next to the Neon database in Frankfurt.
- **Polar SDK API version 2026-10.** The installed SDK (1.9) ships several
  dated API versions; 2026-10 is the one its README calls current. Products
  are tagged with `scout_plan` metadata so `pnpm polar:products` can run
  again without duplicates.
- **Credits arrive only by webhook.** Checkout never grants anything; the
  `order.paid` webhook does, keyed `order:<provider>:<order id>` in the
  ledger. Webhooks are processed inline (they are quick) after being stored
  by their webhook id: a delivery already processed answers 200 without
  acting, a failure answers 500 so Polar retries. A refund for an order that
  has not arrived yet fails on purpose, for the same reason.
- **The plan is derived, never set directly.** `resolvePlan` picks the best
  of an active subscription (active, trialing or past due) and any one time
  plan bought and not fully refunded or charged back: Agency over Pro over
  Starter. Top ups never set a plan. Every billing event recomputes it.
- **Credits never expire.** Purchases add up, Pro's monthly 400 roll over,
  and a canceled subscription keeps what it already received. Simpler to
  explain and kinder than resets.
- **Pro yearly gets 400 leads a month.** Polar charges once a year, so the
  payment grants month one and an hourly Inngest job grants months two to
  twelve on each monthly anniversary of that payment, keyed per order and
  month so it never double grants.
- **Refunds take back a proportional share of credits**, capped at the
  current balance so it never goes negative: spent credits stay spent. A
  lost chargeback counts as a full refund for credits and plan.
- **Fees are estimated** at Polar's 4% + 40¢ per order, because Polar's
  order payload does not carry the fee. Stage 12's profit records use it.
- **Branding follows the current plan.** Reports used to copy the watermark
  and white label flag at creation; now they are read live, so upgrading
  rebrands reports already shared and a refund brings the watermark back.
  Stored PDFs are dropped when the plan or white label settings change.
- **Invoice links are fetched on each click** from Polar (they are signed and
  expire). Polar only has an invoice once one is generated, so a missing
  invoice triggers generation and the receipt is shown meanwhile, then a note
  on the billing page if neither is ready.
- **E2E billing never reaches Polar.** The e2e server gets a fake token, test
  product ids and a test webhook secret, and the tests send signed webhooks
  exactly as Polar would.
- **Checkout retries without the email if Polar refuses it.** Polar checks
  that a prefilled email can receive mail; when it rejects one, checkout
  opens with an empty email field instead of failing.

## Stage 11: Marketing site

- **One pricing config.** Every price, lead count and seat count on the site,
  in the app and in the Polar product copy comes from `src/config/plans.ts`
  through `src/lib/pricing.ts`. `pnpm polar:products` now also syncs product
  names and descriptions and flags any price that differs from the config.
- **"Two months free" was wrong.** Pro yearly ($390) against twelve months of
  Pro monthly ($588) saves $198, which is about four months, not two. The
  claim is now worked out from the config ("Save $198 a year") everywhere.
- **Samples are snapshots kept in the repo.** `pnpm samples:capture` runs a
  real search, scan, report and preview in a dedicated samples workspace and
  writes the JSON and images under `src/content/samples` and
  `public/samples`; `pnpm samples:drafts` adds the real outreach drafts.
  Each sample shows the date it was scanned and a takedown contact. Nothing
  in them is edited by hand.
- **A sample behind a bot wall was dropped.** One site answered automated
  visitors with a 403 challenge page, so PageSpeed, the link checker and the
  security check measured the challenge instead of the site. The sample was
  removed, its cached scan deleted, and scans now detect this
  (`src/server/scan/blocked.ts`) and leave those measurements out rather
  than scoring them.
- **Product screenshots are real and reproducible.** `pnpm
  product:screenshots <url>` signs in to the samples workspace with a test
  session and captures light and dark screenshots of the real app. Run it
  against a server whose `NEXT_PUBLIC_APP_URL` matches its own address, and
  again after the switch to the real domain, because report links in the
  screenshots show that URL.
- **No social proof.** There are no testimonials, customer counts, logos or
  ratings anywhere, and the schema markup carries no reviews.
- **Every absolute URL comes from `NEXT_PUBLIC_APP_URL`**: canonical tags,
  Open Graph URLs, the sitemap, robots and schema markup, through
  `absoluteUrl()`. The support email is `support@` the app's domain, so it
  moves with the domain too; that mailbox has to exist before launch.
- **Share images are generated per page** with the file convention. Inside
  the `(site)` route group Next.js adds a hash to their URLs, so the article
  schema leaves the image out rather than point at a guessed path.
- **Pages that depend entirely on their slug block on it** (`instant =
  false` on sample reports, audience pages and blog posts). They are fully
  static, so this only opts them out of the shared navigation shell.
- **Blog in MDX through `@next/mdx`**, with post metadata in a typed
  registry and a test that every post has its file. `remark-gfm` adds
  tables, configured by name so Turbopack can load it.
- **Legal pages describe the code as it is:** Polar as merchant of record,
  refunds within 14 days that take back the credits from that purchase
  (never below zero), Pro cancelling at the end of the period, chargebacks,
  the processors used, no IP addresses stored for report views, and account
  deletion within 30 days. Governing law is left out until the business
  entity is decided; the pages need a lawyer's review before launch.
- **Contrast fixes in the light theme.** Red text on the pale red badge
  measured 4.36:1 and grey text on muted surfaces 4.39:1, both under AA.
  `--danger` moved from red-600 to red-700 and `--muted-foreground` darkened
  slightly; a `brand-text` token (orange-700) is used for orange text,
  since the brand orange is about 2.8:1 on white.
- **Lighthouse is a script, not a CI gate yet.** `pnpm lighthouse <url>`
  audits 18 marketing pages on mobile and desktop and fails under 95. It
  runs on Node's own TypeScript support, because tsx injects helpers into
  functions that Lighthouse evaluates inside the page.

## Stage 12: Admin, profit records and hardening

- **Workspace slugs resolve clashes in the insert.** Two people with the same name signing up at the same moment both took the "is this slug free?" check, then one failed on the unique index. The insert now uses `on conflict do nothing` and moves on to a suffixed slug. This was the flaky e2e settings test: every test user is "Erin Tester", and parallel first visits raced.
- **Marketing nav jumps to sections on the home page.** Features, Examples and Pricing carry a section id; on `/` they become `#features`, `#examples` and `#pricing`, everywhere else they open their pages. One nav, the same labels on every page. Sample reports now come after features so the indicator moves left to right as you scroll.
- **Smooth scrolling is ours, not CSS.** A capture-phase click handler scrolls same-page hash links below the measured sticky header, pushes the hash, and moves focus to the section. Back and forward between those entries glide from where you were to the restored position. CSS `scroll-padding-top` covers native anchor jumps, find in page and hashes arriving from other pages. Global `scroll-behavior: smooth` was not used because it also smooths router scroll on page changes.
- **Motion loads lazily.** `LazyMotion` with `domMax` loaded by dynamic import, `m` components only (`strict`). The nav indicator is a shared layout animation (`layoutId`).
- **Reveals animate opacity and transform only.** Below-the-fold content renders at opacity 0 until Motion loads; a `<noscript>` style and a reduced-motion rule show it as is. Hero sections never reveal, so the largest paint is never delayed. Hairline grids fade the content inside each cell, not the cell, so the border color never shows through.
- **The page fade skips the first page.** `template.tsx` remounts per page; the fade only plays on client navigations, so first loads paint immediately.
- **FAQ height uses CSS, not JavaScript.** Native `<details>` stays (no JS, find in page, answers in the HTML for search engines); `::details-content` animates a grid row from 0fr to 1fr. Browsers without it open instantly. This is the one animation that changes size; it only runs on a click, so it cannot cause layout shift scoring.
- **Reduced motion means instant.** `MotionConfig` gets a zero duration, reveals are forced visible, jumps use `behavior: "instant"`, the score does not count up.
- **The demo score counts with requestAnimationFrame**, not Motion's `animate`, to keep the animation engine out of the demo bundle. The ring's color and spoken score stay on the real score while the number counts.
- **The profit report follows the Hackmas format.** Each order row is order id (the Polar order id, so it can be matched with the Polar dashboard), date, currency, gross amount (pre-tax net from Polar, since tax is passed through), refunds, chargebacks and payment processing fees. Costs are a separate section: API costs from `usage_costs` grouped by provider, and costs entered by hand. Net profit is gross less refunds, chargebacks, fees and every cost. The window defaults to the contest start (20 Dec 2026) through today, in UTC.
- **Processing fees are estimated.** Polar does not return the fee per order, so each order stores 4% + 40¢ of the gross (`PROVIDER_FEE`), and the report says so beside the number. Orders are dated by when they were paid, falling back to when they were created.
- **No customer details leave the database for the profit report.** The query selects money columns only; the page and the CSV never see a name or email. The CSV export is a route that answers 404 to anyone not on the admin list, writes an audit entry and is never cached.
- **Admin lives inside the app shell.** `ADMIN_EMAILS` is the allowlist, and the address must be verified. Everyone else gets the normal 404, so the page does not reveal that it exists, and the sidebar link only shows for admins. Costs outside the app (ads, marketing, tools, hosting, other) are entered on `/admin/costs` and count on the day they were paid.
- **Turnstile runs through the Better Auth captcha plugin** on magic link and Google sign in, which is also sign up and the free trial. The widget is invisible unless Cloudflare wants a click, and gets a fresh token for every attempt. Cloudflare test secrets skip the action and hostname checks so local keys work. It is off on the e2e server, which never reaches the network.
- **Rate limits live in Postgres.** One table of fixed windows, updated with an atomic upsert, so every serverless instance shares the counts. If the table cannot be reached the request is allowed and Sentry is told: a database blip should not lock everyone out. Limits cover sign in (per IP and per inbox), searches, scans (weighted by the number of leads), reports, outreach, invites, checkout, proposal accepts, PDFs and public view tracking. Better Auth's own in-memory limiter is turned off for the two sign in paths so there is one source of truth.
- **One free trial per inbox.** `trial_claims` records each normalized email (lowercase, no +tag, Gmail dots removed); a second account for the same inbox gets a workspace but no trial credits. Existing users were backfilled in the migration. Throwaway inbox domains are refused at sign in, and onboarding now runs the same search limits as the search form and cannot be replayed.
- **The e2e server runs offline.** With `SCOUT_E2E_OFFLINE=1` and a database on this machine (never Neon), background jobs run inline instead of going to Inngest, discovery and scans answer from the recorded fixtures the unit tests use, AI answers Scout's two prompts with fixed copy, and checkout goes straight to the return page; the test then pays with a signed webhook, which still goes through the real signature check. Every real service key is blanked as well. Before this, tests that started a search or scan sent events to the real Inngest account. The real sandbox checkout was verified by hand in Stage 10.
- **The e2e server is its own origin.** It sets `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to its own port, so the browser can sign in there. Magic link tokens are stored hashed, so tests make a link for the same inbox with a Better Auth instance that hashes the same way, and open it. The form submission and the link verification stay real.
- **Accessibility is tested, not eyeballed.** axe checks every public page, app screen and admin screen against WCAG 2.2 AA in light and dark. The dark theme red is lighter so it passes as text on its own tint; solid red badges use a new `danger-foreground` (dark text in the dark theme, where white on that red is under 3:1). Buttons whose visible text differed from their label now lead with the visible text, and search result links are 24px targets.
- **No screen scrolls sideways.** A test checks every app screen at phone and tablet widths. The command menu button now shrinks on phones, the lead profile grid is constrained to one column below desktop, and plan cards stack when the billing section is narrow (a container query, since the sidebar takes the width on tablets).

## Sign in with GitHub (and Apple, later)

- **GitHub asks for `user:email` only.** Better Auth adds `read:user` by default; Scout turns that off. The public profile is still readable with that scope, and the email used is always the primary verified address from `/user/emails`, never the public profile email, which can be any address. With no verified primary email, sign in stops with a message that says what to do, rather than making an account on an address nobody proved.
- **One account per verified email.** Signing in with a provider whose verified email matches an existing account adds the provider to that account, whether it was made by email link or Google. Better Auth only links when both sides have verified the address: Google is trusted outright, GitHub counts because Scout only ever passes its primary verified email, and an account whose own email was never verified is not linked (the person is told to sign in the original way and connect from Settings). The policy lives in `src/lib/sign-in/linking.ts`, and the linking tests run that same object.
- **Connecting from Settings may use a different email.** A signed in user connecting GitHub is proving both accounts, so `allowDifferentEmails` is on for that explicit connect. A GitHub account already connected to another Scout account is refused.
- **Scout guards the last way in, not Better Auth.** Better Auth refuses to unlink a user's only account row, but email link users have no account row at all: a magic link user who connected GitHub could never disconnect it. `allowUnlinkingAll` turns that rule off, and a small plugin runs before the unlink endpoint instead: it counts the email link (always on) plus connected providers, and refuses to remove the last one. Better Auth's fresh session rule still applies, so an old session is asked to sign in again first.
- **Apple is ready behind `AUTH_APPLE_ENABLED`.** The provider, its button, its settings row and Apple's callback origin all switch on only when the flag is `true` and both keys are set, so turning it on is an env change and a redeploy. The flag is off and the keys are empty until there is an Apple developer account. GitHub needs no flag: its button shows when both keys are set.
- **A real `/signup` page.** It is the same form and the same steps as `/login` (both sign in existing users and create new ones), worded for someone new. "Start free" buttons now open it; "Sign in" still opens `/login`. Failed provider sign ins come back to the page they started on.
- **Linking is tested in process.** The tests run a Better Auth instance with Scout's own linking policy, GitHub options and guard on the local test database, with github.com and api.github.com replaced by a fake. They go through the real `/sign-in/social`, `/link-social` and `/callback/github` endpoints, so state, cookies and the linking decisions are Better Auth's own. The e2e server has fake GitHub keys so the button always shows; no test clicks through to GitHub.

## Brand

- **The S is as tall as the "t", as specified.** Geist Bold's "t" is 0.662em; the S is drawn at that height plus the 0.012em overshoot Geist's round letters have, so its curve sits on the baseline like the "c" and "o". The exported PNGs in `brand/` draw the S a little taller (cap height) with a wider gap; the component follows the written spec, with the gap set from Geist's own S side bearing so the S spaces like a letter.
- **The logo is text with a drawn S.** "cout" is real Geist Bold text. A transparent "S" with negative letter spacing equal to its width sits before the drawing, so the logo copies, indexes and reads as "Scout", and links around it pass the label-in-name check, with no visible change. The whole logo is `role="img"` named "Scout". The dot follows the theme; a `theme` prop pins it for fixed light or dark surfaces.
- **Icons are generated from the brand SVGs.** `pnpm brand:icons` writes the favicon (SVG, and an .ico at 16, 32 and 48), the 180 px Apple icon, the 192 and 512 px manifest icons and the email logo. The app icon is drawn full bleed because iOS and Android apply their own corner mask. Served copies leave out the C2PA content credentials, which were 95% of each SVG; the originals in `brand/` keep them.
- **Share images follow the brand share card.** Near-black, the full logo, the page title and the domain in orange, centered. Page titles stay per page; the home card uses the brand tagline "Find clients who need you.". Sample reports keep their score. The domain comes from `NEXT_PUBLIC_APP_URL`. Satori and React PDF cannot align a drawing to a text baseline, so each lifts the S by its measured baseline offset.
- **Emails show a PNG logo.** Email clients do not reliably show SVG, so the layout links a 3x PNG of the wordmark at `/brand/scout-logo-email.png` on the app's own domain, with alt text "Scout" for clients that block images. Free plan reports, PDFs and proposals credit Scout with the logo; white label is unchanged.

## Launch on Netlify

- **Netlify hosts Scout, not Vercel.** The site builds from `netlify.toml` with Netlify's Next.js runtime (OpenNext), which needs no plugin entry. pnpm installs are hoisted (`PNPM_FLAGS=--shamefully-hoist`) because the runtime expects a flat `node_modules`. `vercel.json` is gone.
- **Every request fits in 60 seconds.** Netlify's synchronous functions stop at 60 seconds and the limit cannot be raised. Each slow call (Context.dev, PageSpeed, Gemini) already runs as its own Inngest step, so each step now times out at 45 seconds (Context.dev's own time limit at 40), Inngest checkpoints after 8 seconds, and the search progress stream closes at 50 seconds and the browser reconnects. The numbers live in `src/config/runtime.ts`, and a test checks they add up. The in-app fallback for a search or scan Inngest never picks up runs inside the same limit, so on Netlify it is a safety net and production depends on Inngest.
- **Production has its own database in US East.** The Netlify team is on the free plan, where functions run in US East (Ohio) and the region cannot be changed. A query from Ohio to the Frankfurt database costs about 90 ms, and app pages make several in a row, so production got a new Neon project, "Scout Production", in aws-us-east-2 next to the functions. Development keeps the Frankfurt project, and production data never mixes with test and sample data. The privacy policy says servers and data are in the US. This replaces the earlier plan to pin functions to Frankfurt (`fra1`).
- **Netlify details the code relies on.** The visitor's IP comes from `x-nf-client-connection-ip` first, which Netlify sets and a client cannot forge. Sentry's environment comes from Netlify's build context (`CONTEXT`, copied into `DEPLOY_CONTEXT` at build time because it does not exist at run time), so preview deploys report separately from production. The site builds from the GitHub repository on Netlify's Linux machines rather than from a local deploy, so native image binaries match the server.

## Live test with real APIs

- **`DEV_CREDIT_CAP` limits a live test's spend.** Set to a number in development, it caps the businesses one search keeps and the leads one scan request includes, and the web search is skipped once Maps fills the cap. It is ignored whenever `NODE_ENV` is production, so it cannot shrink results on the live site even if it is set there by mistake. A 5 business test (one search, five scans) costs 61 Context.dev credits, about $0.12: 1 for the Maps listing, then per site 1 for the page, 1 for the phone screenshot and 10 for the brand kit.

- **Every app page has its own loading boundary.** Next.js checks in development that a navigation into each page can show something at once, and a `loading.tsx` in the app group does not count for the pages below it. Each page folder now has a `loading.tsx` with the same skeleton, which clears the warning on every app screen without changing what anyone sees.
- **A missing form on the home page is not "no way to get in touch".** Only the home page is scanned, so when it links to a contact page or to online booking, the missing form is a low severity note ("No enquiry form on the home page") instead of a high one. Booking is now also found from wording like "Book Appointment" and from links to booking or scheduler pages, not only from known booking tools.
- **A refused AI call is reported, not blamed on the setup.** When Gemini refuses a request (a bad key, no billing, a blocked model), the user sees "Email writing isn't available right now" and the cause goes to the server log and Sentry. The old message told users to add `AI_API_KEY` even when it was set.

## Before going live

- **New workspaces start empty.** Provisioning creates the workspace, its pipeline stages and the trial credits, and nothing else: no sample prospects. The overview shows "Find your first leads" with one action, Start a search, until the first lead exists, and each widget has its own empty state. Example leads stay on the marketing site only, each marked "Example".
- **One support address, from `SUPPORT_EMAIL`.** It defaults to support@tryscout.website, is checked as an email, and is baked into client code at build time so the footer and error screens can show it. Every email gets a "Need help?" line and replies go to support unless the email is about someone else (a proposal signer). No address is ever built from the app URL.
- **Back goes where the user came from.** Each tab keeps its own short history of Scout pages in session storage. A back control steps back through the browser when the previous page was in Scout, so scroll position, filters and search come back as the browser restores them; after a direct visit it goes to the page's logical parent instead. The leads table keeps its filters, sort and columns in the URL for the same reason. Breadcrumbs show from tablet width up; phones get the back control only.

## Notifications

- **One delivery path for every event.** `notify()` takes an event, the people to tell and the words, and each person's preferences decide in app, push and email. Seven events: scan finished, report opened, reply logged, proposal accepted, payment received, credits low and next step due. The emails Scout already sent (report opened, proposal accepted, deal reminders) now go through the same preferences.
- **Defaults are quiet by email.** Every event is on in app and by push. Email is on only where Scout already emailed (report opened, proposal accepted, next step due) and for low credits, so turning on Scout doesn't fill an inbox with scan results.
- **Who hears what.** Scans, low credits and replies go to the whole workspace, except that the teammate who logged a reply is not told about it. A report opening goes to whoever created the report, a proposal acceptance to whoever wrote it, falling back to the workspace owner. Payments go to the owner and the buyer. Next steps go to the deal's owner.
- **Every delivery is a row, which is how repeats are stopped.** Each notification is stored even when in app is off for that person (hidden from the bell), and a dedupe key per person makes a retried job or a second webhook a no-op on every channel. Low credits warn at 3 or fewer, at most once a day; next step digests go once per hourly run.
- **A scan that comes from the 14 day cache sends no "scan finished".** Its score shows on the lead as soon as the scan is asked for, so an alert would only repeat what is already on screen, and a bulk scan of cached leads would send one per lead. Only scans that actually run in the background notify.
- **The bell refreshes without a socket.** It reloads when opened, when the tab regains focus and every minute while visible. Netlify functions can't hold connections open, and a minute is fast enough for these events. Marking read shows at once and saves in the background. The bell shows the current workspace's notifications.
- **Web push uses VAPID keys and the standard Push API.** The browser's permission prompt only opens from the "Turn on push notifications" button in settings, never on page load. Settings explains that iPhone and iPad need Scout added to the Home Screen first, which is when Safari allows push. Dead subscriptions are deleted when the push service reports them gone. Without the VAPID keys, push is off and settings says so.
- **The service worker only adds an offline page and push.** It caches the offline page and the files that page needs, and nothing else, so the app is never stale. It is registered in the signed in app only, after the page loads, so marketing pages keep their Lighthouse scores. Chrome's install prompt is caught when the app loads and offered from settings; Safari gets written steps, as it has no prompt.
- **How notifications are tested.** Unit tests cover the channel rules, the delivery (preferences, dedupe, hidden rows, failures) and the words for all seven events. The e2e suite causes six events for real (a scan, a prospect opening a report, a signed payment webhook, a teammate's move to Replied, a client accepting a proposal, low credits) and checks the bell, the preferences and that in app off is respected. Next step digests come from an hourly job, so their grouping is unit tested instead.

## Overview widgets

- **The overview is a grid of widgets each user arranges.** Nine widgets: leads found, revenue won, pipeline value, credits left, top opportunities, next steps due, reports viewed, recent activity and the 30 day activity chart. Customize turns on editing: drag a widget by its handle (or move it with Space and the arrow keys), and use its menu to resize, move earlier or later, or remove it. Hidden widgets come back from Add widget; Reset restores the default.
- **Sizes are column spans, not free resizing.** Small is a quarter of a wide screen, medium a half and large the full width; on tablets they span one or two of two columns, and phones always show one column. List widgets don't come in small, where they would be unreadable.
- **Saved per user, not per workspace.** A layout follows its user across workspaces and is stored as a list of widgets with sizes, read defensively so a widget removed in a later release is skipped. No saved row means the default layout. Changes save 0.4 seconds after the last one, so a burst of moves is one write.
- **Recent searches left the overview.** The Searches page and the command menu already list them, and the dashboard holds the widgets asked for.
- **Native home screen widgets are out of scope.** Widgets on a phone's or computer's home screen (iOS WidgetKit, Android App Widgets, Windows widgets) can only come from a native app. Scout is a web app installed as a PWA, which browsers don't let draw home screen widgets. Push notifications and the installed app cover the "glance without opening Scout" need for now.

## Stage 13: lead engine

- **OpenStreetMap is the main source because it is free and worldwide.** Nominatim turns the place into a point and a box (one request a second, Scout's own User-Agent, cached for 30 days by query). Overpass returns businesses for the niche's OSM tags. Its coverage varies: dense in much of Europe, thin in parts of the US and Africa, so any part of the area with fewer than six businesses also asks Context.dev's map listings, which cost a little and are logged in usage_costs. The public Overpass servers are busy at times; each one is retried with backoff (1 s, then 2 s) before the next is tried, all inside a 45 second budget so a job step stays under Netlify's limit.
- **Large areas are searched piece by piece.** A city or region is split into a grid of squares (6 to 40 km a side, about 8 across), searched nearest first, four squares per job step. A search stops after its first batch and keeps a cursor; Load more requeues it for the next batch. Each batch has its own idempotency key (search id plus page), so a retried click never runs a batch twice and a finished batch never blocks the next one. A queued search is rescued by the age of its last update, not its creation, so a search that has been loaded more than once is not rescued by mistake.
- **Duplicates are found by name plus address plus phone, not by domain alone.** Two listings are one business when they share a website, or when their normalized name (legal suffixes like Ltd or LLC dropped) matches and so does their phone (last 9 digits), their street address or their spot to within 150 m. Businesses without a website have no domain, so a domain only rule would let them repeat; in the global cache they are keyed by name plus phone, else address, else spot. A chain with several branches stays several businesses because their addresses and phones differ. A business listed under two quite different names can still appear twice; that is accepted.
- **Google Places is optional and off.** It runs only when `DISCOVERY_GOOGLE_PLACES=true` and `GOOGLE_PLACES_API_KEY` is set, on squares the free sources left thin. Text Search with phone, website and rating bills about $0.035 a request, recorded in usage_costs without netting off Google's free monthly allowance, so costs are never understated.
- **No website leads are scored without a scan.** A business with a phone or address but no website starts at 90, plus 5 with fewer than 10 reviews and 5 with no social page, capped at 100: they need a site more than almost anyone. Scans add a "few reviews" issue (medium with none, low under 10) when the listing has a review count; without one, nothing is assumed.
- **Contacts are found as part of the scan, from public pages only.** After a scan saves, Scout reads the homepage it already fetched plus up to two contact, team or about pages. Each page is fetched directly first (free) and through Context.dev only if that fails, which is logged as a cost. Emails are checked for syntax and for MX records by DNS; there is no SMTP probing. Role inboxes (info@, hello@) are marked apart from named ones. Owner or manager names are kept only when a page states the role next to the name. Nothing behind a login, no personal home addresses, and phones come only from the business's own pages and listings. Contacts are cached on the business for 14 days, like scans, and shared across workspaces because they are public business details.
- **Each contact shows a confidence.** High: an email linked as mailto on the business's own domain, or a phone, WhatsApp link, contact form or social page published on its own site. Medium: an own domain email read from page text or a listing, an address on a free mail provider, a social page from a listing, or a named owner or manager. Low: any email whose domain has no mail servers, or one on a domain that is neither the business's nor a mail provider. The source and page are shown next to it.
- **Pitching a business with no website costs one credit.** There is nothing to scan, so the first pitch unlocks the lead instead, through the same ledger. The prompt changes to "you do not have a website yet" and drops the report link, as there is no report. Later drafts are free.
- **Follow up reminders reuse the pipeline.** Logging outreach with a follow up date adds the lead to the pipeline if needed, moves it forward (sent to Contacted, replied to Replied, meeting to Meeting) and sets the deal's next step. The hourly next step reminder then sends it, through the same notification preferences. One reminder system instead of two.
- **Do not contact is enforced where pitches are written.** A workspace list of emails, domains and phone numbers. Scout refuses to draft for a lead whose domain, or any email, phone or WhatsApp number from its listing or found contacts, matches (a domain entry also covers its subdomains and email addresses), and the outreach panel says why. Any member can add an entry; only owners and admins can remove one, so a block can't be lifted by accident.
- **CRM export is a paid plan feature, built on the server.** Starter, Pro and Agency can export leads with contacts, score, top issues and report link in three column layouts: Google Sheets (plain headers), HubSpot (its contact and company property names) and Pipedrive (person and organization fields). The trial can't, because exports are the easiest way to take leads out in bulk. Exports run on the server so the plan check can't be skipped, and each one is in the audit log.
- **Costs are shown before bulk actions.** Bulk scans show "Uses N credits" beside the button, counting only leads not yet unlocked, and "Free: already unlocked" when there are none. Finding businesses never costs credits; searches stay limited per day to protect the free sources.
- **A cached scan still gets its contacts.** When a lead reuses a scan from the 14 day cache, no scan job runs, so a separate "Find contacts" job reads that scan's stored home page instead. It skips businesses whose contacts are already fresh and is off in the offline e2e build. The live test found this: a dentist scanned while recording fixtures came back with a score but no contacts.
- **A fourth Overpass server.** During the live test two of the three public Overpass servers answered 504 "overloaded" for minutes at a time. VK Maps' public instance (listed on the OpenStreetMap wiki) now sits second, after overpass-api.de, so a busy afternoon falls through to a server that answers instead of spending the time budget on retries.

## AI fallback

- **A rate limited request is retried on a second model.** `AI_MODEL` (gemini-3.5-flash-lite) answers first. When it returns 429 (a rate limit or used up quota, `RESOURCE_EXHAUSTED`), the same request goes once to `AI_FALLBACK_MODEL`, which defaults to `gemma-4-31b-it` (Gemma 4 31B, from the Gemini API model list). Other errors (bad key, billing not enabled, bad request, server errors) do not switch models: a second model would fail the same way or hide a real problem. The fallback sits behind the same `AiProvider` interface, so callers do not know it exists.
- **Gemma gets the schema in its instructions.** Google documents system instructions, thinking on or off and the Interactions API for Gemma 4, but not structured output. So Gemma requests carry no `response_format`; the JSON Schema is appended to the system instruction instead, and the answer goes through the same Zod validation and one retry as Gemini's.
- **Every call records the model that answered.** usage_costs metadata has `model` and, when the fallback answered, `fallbackFrom`. Gemma 4 is listed as free of charge with no paid tier price; until a bill confirms that, its calls are recorded at the primary model's price so a fallback never makes costs look lower.
- **Not tested live yet.** The Google project has no billing, so every model, Gemma included, currently returns 403 "free tier not available". The adapter, fallback and cost records are covered by unit tests; the first live call after billing is enabled will confirm Gemma's JSON answers.

## Messages for leads without an email

- **Messages replace emails when there is a phone but no email.** If Scout found a phone or WhatsApp number for a lead but no email address, and the lead is not on the do not contact list, the outreach section offers "Write messages" instead of "Write emails": a WhatsApp or SMS opener, two follow ups and a 30 second call script (opening line, the offer, and an answer to "how much does it cost"). Leads with an email keep the email drafts. Messages and emails share the same daily writing limit.
- **The opener always fits one text message.** Scout finishes the AI's opener itself: the message, the report link when there is one, the sender's name and business, and `Reply "stop" and I won't message again.` If that runs over 300 characters it drops the business name first, then uses the shorter `Reply "stop" to opt out.`, and only then trims the message, so the link, name and opt out are never cut. Follow ups get the same name and opt out without the link, under the same 300 character rule. The counter turns red if the user edits past 300.
- **WhatsApp and call links need an international number.** Phones are converted with libphonenumber using the business's country (a UK listing's "020 7946 0018" becomes +442079460018), so wa.me and tel: links work from any country. WhatsApp links found on the site are already international. When no country code can be worked out, WhatsApp is hidden and the panel says why; Call dials the number as listed (a local number works from the same country) and Copy SMS text still works. Opening WhatsApp or calling moves the lead to Contacted, like sending an email does.
- **AI failures say why and offer a template.** A 403 that mentions billing or the free tier shows "AI billing not enabled", a 429 shows "Rate limit reached", other failures say the writer is unavailable. In each case the user can still fill a ready made template with the lead's real details (name, city, top issues or the no website pitch, price range, report link), for emails and for messages. Templates run no AI, cost nothing beyond the normal unlock and are recorded with the model "template". When AI_API_KEY is not set the template button shows straight away.
- **Search results must match the niche by category.** Listings from map sources often include neighbours that are not the niche (a hardware store in a plumbers search). A listing is kept when one of its categories matches the niche's keywords; its name only decides when its categories are missing or generic (contractor, establishment, point of interest and similar). OpenStreetMap results are always kept, because they were found by the niche's own tags. A free text niche outside the catalog matches on the words typed ("escape rooms" matches "escape" or "room").
- **The message drafts table is not in production yet.** Migration 0022 (message_drafts), like 0013 to 0021, runs on the production database at launch, before the first deploy.

## Leads table and Opportunity Score

- **The Opportunity Score has three parts.** Website (up to 60 points): the scan's website score, or 92 for a business with no website. Business (up to 25): review count on a log scale that tops out at 300, and rating from 3 to 5 stars, with ratings from fewer than 20 reviews pulled toward the middle. Reach (up to 15): a person's email, then a shared inbox, then phone only, then a contact form, then social pages; emails whose domain takes no mail don't count. Only a failing site at a busy, top rated business with a named email scores 100. On the dev data, 11 leads used to sit at 95 to 100; they now spread from 25 to 77 with none at 100. Ties sort by review count.
- **Two numbers, kept apart.** The scan keeps the website's own score, which the audit report shows the business owner as website health and the lead page shows as the website score. The lead keeps the full Opportunity Score, used for sorting, filters, the dashboard and notifications. The lead page shows the three parts, which always add up to the number in the table.
- **Scores are recomputed when their inputs change.** After a scan saves, after contacts are found, when a lead reuses a cached scan and when a business with no website is found, every lead of that business is rescored in every workspace, since the inputs are shared business data. `pnpm leads:rescore` brings existing leads up to the formula; it ran on the dev database and is a launch step for production.
- **Score colors follow the label bands.** Hot leads (70 and up) are red, warm leads (40 to 69) amber, low priority green, everywhere a score is shown. Before, the color came from the website quality bands, so a "Warm lead" at 61 showed red.
- **Off niche listings are kept and hidden, not dropped.** A listing's first two specific categories decide whether it fits the niche, so a travel agency that ticks "Real estate agent" sixth is off niche. Discovery keeps up to 20 off niche listings per page after the ones that fit, and only listings that fit count toward a page and the result cap. The leads table and the search page hide them with "Hidden N off niche results, show anyway"; the check runs when the list loads, so older searches benefit too. OpenStreetMap results and leads added by hand are never off niche.
- **The table sizes its own columns.** Phone, rating, score and checkbox columns have set widths; Business, Category and City share the rest (Business the most) above a minimum. The default columns fit at 1280px with the sidebar open. When they fit, nothing scrolls sideways and the header sticks under the top bar; when extra columns no longer fit, the table scrolls inside its frame and the header stays in place, since a sticky header can't stick to the page from inside a sideways scroller. Long values are cut with an ellipsis and shown in full on hover, never wrapped.
- **Phones get cards, not a table.** Below 768px each lead is a card with its name, flags, score, category, city, rating and a tap to call phone, in the table's order and with the same selection. A sideways scrolling table on a phone showed only the business name.
- **Quick filters are totals.** All leads, hot leads, no website and contacts found are counted over every lead shown in the workspace, so the numbers stay put as filters change. Each toggles its own filter; All leads clears those three. "Found by" and "Added" are hidden by default; grouping by search uses the existing search filter.

## Outreach from templates, AI off

- **AI writing is off behind one flag.** `AI_ENABLED` defaults to false. While it is off, `getAi()` returns null, so no code path can reach the AI provider; the AI email and message panels, the AI error messages and "Rewrite the redesign copy" are hidden, and the redesign preview uses copy built from the business's name, niche and city. The AI code stays in place: setting `AI_ENABLED=true` (with a key) brings it back next to the templates. e2e runs with it off unless `E2E_AI_ENABLED=true`, which also runs the AI outreach specs on the offline AI.
- **Ten templates, one source.** `src/config/templates.ts` holds Scout's defaults: seven emails (no website, weak site, mobile, Google, two follow ups, breakup), a WhatsApp or SMS opener and follow up, and a call script. Tests keep first emails under 120 words, every email with an opt out line, every message with "Reply STOP", one question per email and no spam words.
- **Blank details never become claims.** A template's tokens are filled from the lead and the sender profile. Optional tokens (studio, portfolio, signature, address, "with strong reviews", price) vanish quietly; when a required one is blank, its whole paragraph is left out and the panel says which detail was missing. City, niche and "what you do" fall back to "your area", "local businesses" and "help local businesses with their websites", so the paragraph with the report link is never lost because onboarding skipped a question. "With strong reviews" appears only at 4 stars or more from 10 or more reviews.
- **Scout recommends one template per channel.** No website gets the no website email; a top issue about phones or speed gets the mobile email; a search issue gets the Google email; anything else the weak site email. Each email logged without a reply moves the recommendation along: follow up 1, follow up 2, then the breakup. Messages go opener, then follow up. The person can pick any template.
- **Workspaces save their own versions.** Settings, Templates edits a template for everyone in the workspace (anyone can, since everyone sends with them), and Reset goes back to Scout's default by deleting the saved row, so later improvements to a default reach every template nobody changed.
- **The sender profile is per person.** Each teammate signs with their own name, studio, what they do, portfolio link, starting price and signature, filled at first from their account, the workspace name, the onboarding service and the workspace price range. Until name, studio and what they do are saved, the lead page asks them to fill it in.
- **Sending logs itself.** Opening an email in the email app, copying it, opening WhatsApp or copying the SMS text adds an outreach log entry (channel, the template's name, status sent) with the template's suggested follow up (3 days after a first email, 4 after follow up 1, 7 after follow up 2, none after the breakup), which also becomes the deal's next step. Clicking the same action again within 10 minutes is one send. Copying an address, copying the call script and calling are not logged: the person logs how a call went. A new SMS channel was added to the outreach log for copied texts.
- **Contacts carry the same words.** Every email found has "Open in email app" (with the chosen template) and "Copy email"; every phone has Call, "Open in WhatsApp" with the chosen message, and "Copy SMS text". On a locked lead or one on the do not contact list these open empty and log nothing.
- **A lead with no website is unlocked before templates.** It has nothing to scan, so the first pitch spends its one credit, as pricing says. The panel offers "Unlock for 1 credit" and links to billing when there are no credits.
- **Reports are made on the first visit.** A scanned lead without a report for its latest scan gets one when its page opens (in the browser, so prefetching never creates one), so every template can link to it. Creating a report is free.
- **Public copy follows the code.** The features page, FAQ, demo, privacy policy, terms, blog and help no longer describe AI drafts in three tones. The home page demo shows the template Scout would recommend, filled from the sample's real audit and signed "Your name / Your studio". The product screenshots were retaken with the templates panel.
- **Not in production yet.** Migrations 0023 (sender_profiles), 0024 (outreach_templates) and 0025 (SMS channel) run on the production database at launch with the earlier ones.
- **Messages get their own, shorter offer.** WhatsApp and SMS openers use `{message_offer}` ("I made a free review of your website: <link>") instead of the email's longer offer line, and the opener's wording is tighter, so a long business name, studio name and report link still fit in 300 characters. A test fills it with a 40 character name and a real report slug.

## How it works guide

- **One source for the guide.** `src/content/guide.ts` holds the six step flow (Search, Scan, Contact, Pitch, Track, Win), 16 sections, the five tour stops and the FAQ. Plan names, prices and credits in it come from `src/config/plans.ts`, so the guide can't drift from pricing. The public page, the in app guide, the "?" panels and the tour all render from it.
- **Two homes, same words.** `/how-it-works` is public, linked from the header, footer and pricing. The in app copy lives at `/app/help`, a literal path, because `/help` is the public help center; it adds search across every section, Replay tour, the FAQ and links back to the public site. The sidebar's Help link and Cmd K "How it works" open it.
- **Help without leaving the page.** Every app page title has a "?" that opens its guide section in a side panel, with "Open the full guide", the support email and links to the public site. Settings picks the section from the open tab (billing opens credits, branding opens white label).
- **Real pictures.** Each section shows a screenshot of the real app taken from the samples workspace (`pnpm product:screenshots`), in light and dark; the Opportunity Score section shows the live breakdown component with an example lead, labelled Example.
- **The tour runs once per browser.** The five stop tour opens on the dashboard until it is finished or skipped, then a `scout_tour=done` cookie (one year) keeps it closed. The layout reads the cookie on the server, so the tour never flashes. A cookie rather than a database flag keeps it free of a migration and lets a teammate on a new device see it once; Replay tour in the guide opens it any time.

## Deploy

- **Brand kits load when a lead is opened, not when it is scanned.** A brand lookup costs Context.dev credits, and bulk scans ("Scan next 50") used to pay for 50 kits nobody might look at. Scans now skip it. A scanned lead's page looks up the kit once, in the browser so a prefetch never pays, then makes the report so it still uses the business's colors (a failed lookup still makes the report, in Scout's colors). A kit is reused for 90 days; when the brand API knows nothing, an empty kit is saved so the next visit doesn't pay again, and the Brand kit card stays hidden. The cost is recorded in usage_costs as `brand_kit`, against the lead. Contact details the brand API knows (phone, email, address) still fill gaps in the listing, as they did during scans, and the business's leads are rescored.
- **Production guards.** `DEV_CREDIT_CAP` is ignored whenever NODE_ENV is production, so it can't limit real searches even if set. `AI_ENABLED` is unset (false) in production.
- **A purchase is celebrated, once.** When a buyer comes back from checkout and the payment is recorded, the billing page opens a welcome dialog for what they bought: what the plan includes, the new balance and two first steps (start a search, then the step that gets the most from the plan: sender profile for Starter, logo and colors for Pro, invite the team for Agency). A short confetti burst plays unless reduced motion is on. Closing it removes the checkout from the address, so a refresh doesn't replay it.
- **And welcomed by email, once.** The order's first credit grant sends a welcome email to the buyer (or the owner when the order names nobody), keyed by order so webhook retries never send twice. Renewals send nothing; the in app and push "Payment received" notification still covers them. The email is transactional, so it doesn't follow the notification email toggle. A failed email is logged and never fails the payment. Polar, as merchant of record, sends the receipt; the email says so and links to invoices.
- **One source for the welcome.** `src/content/plan-welcome.ts` holds each plan's title, benefits and first steps, built from `src/config/plans.ts`. The dialog and the email both read it, and a test keeps white label and proposals off plans that don't have them.
- **The Netlify badge.** Netlify adds a "Powered by Netlify" badge to sites on its free plan, for every visitor. Its setting (`built_with_badge_enabled`) can't be turned off through the API on this plan.

## Compliance

- **An acceptable use policy of its own.** `/acceptable-use` spells out what the terms already implied: one to one outreach only, no spam, bulk or automated messaging, the anti spam basics for the US (CAN-SPAM), the UK (PECR and UK GDPR) and the EU (GDPR, plus countries like Germany that need consent even for business email), and every opt out honored on every channel. It is linked from the footer, the terms, and under the sign in and sign up buttons ("By continuing you agree…"), since either page can create an account.
- **What a business publishes is shown; private people found elsewhere are not.** Contacts from the business's own website, its listing (OpenStreetMap, Google) or its social pages are all shown, Gmail addresses and named owners included: the business chose to publish them. The brand profile (Context.dev) is the one source Scout reads that is not the business itself, so from it Scout drops what looks like a private person: a mailbox address (Gmail, Hotmail…) that is neither a shared inbox nor named after the business, and LinkedIn `/in/` profiles. Addresses filled in from the brand profile before this change were not traced back, since their source wasn't stored.
- **Exports are for leads being worked.** The CSV export moved from the Leads table to the Pipeline page and contains only the workspace's pipeline leads (any stage), newest first. Search results can't be exported in bulk, and the "Export selected" bulk action is gone. Each workspace can export 200 rows a day (`LEAD_EXPORT_DAILY_LIMIT`), counted from the audit log's `leads.exported` entries since midnight UTC; an export with fewer rows left gets the newest ones up to the allowance, and one with none left is refused (429). The menu shows what is left. The limit is per workspace, so adding teammates doesn't multiply it.
- **Every template says who sends it.** One line, "Scout never sends messages for you. You send each one yourself.", sits under the template on the lead page (email, WhatsApp or SMS, call script), under each template in Settings, and under AI drafts for when AI comes back. It comes from one component (`SendYourselfNote`), so the wording can't drift.
- **Audits lead, finding follows.** The home page headline, its meta description, the share image's alt text and the site's tagline (used in the default title, the footer, the web manifest and the schema markup) now lead with website audits and branded reports. Finding businesses moves to the second sentence and stays a feature everywhere else (features page, how it works, pricing). This replaces Stage 13's "Find businesses anywhere in the world…" headline.
- **A second payment provider on stand by.** `PAYMENTS_PROVIDER` ("polar", the default, or "lemonsqueezy") picks the provider behind the PaymentProvider interface. Polar is unchanged. The Lemon Squeezy adapter (`src/server/payments/lemonsqueezy`) covers the same interface, built from Lemon Squeezy's API docs and tested only against those docs' payloads: hosted checkout (with Scout's own checkout reference in the return URL and custom data, since Lemon Squeezy has no `{CHECKOUT_ID}`), receipts, and webhooks checked by their hex HMAC-SHA256 `X-Signature`, with `order_created` → order.paid, `order_refunded` → order.refunded (the pre tax share, as Polar reports), and subscription events → subscription.changed (cancelled stays active until `ends_at`). Refunds are issued in the provider's dashboard and reach Scout as webhooks, as with Polar. No Lemon Squeezy keys are wired, so choosing it turns billing off rather than half on. Before a real switch: wire the keys and variant ids, handle renewals (`subscription_payment_*`, whose invoices need a subscription lookup to know the plan), disputes and the customer portal, then test in Lemon Squeezy's test mode. Each provider has its own webhook URL (`/api/webhooks/polar`, `/api/webhooks/lemonsqueezy`), and only the one running billing accepts events. Lemon Squeezy's docs say it no longer accepts new sign ups and shuts down on 31 March 2027, so the interface, not this adapter, is what carries over to another provider.

## Creem

- **Creem runs billing, live.** `PAYMENTS_PROVIDER=creem` picks the Creem adapter (`src/server/payments/creem`) behind the same PaymentProvider interface; Polar's adapter is untouched and still works with `PAYMENTS_PROVIDER=polar`. A live key uses `api.creem.io`; only a `creem_test_` key goes to Creem's test API, so production can't end up in test mode by accident.
- **Checkout.** One Creem product per plan (`CREEM_PRODUCT_*`), the buyer's email prefilled, and the workspace, buyer and plan in metadata. Buyers return to `/app/billing`, which opens the billing page with Creem's `checkout_id`; the page waits for the payment webhook and then shows the welcome. Nothing is granted from the redirect.
- **Webhooks** at `/api/webhooks/creem`, verified by the `creem-signature` header (hex HMAC-SHA256 of the raw body, compared in constant time) and stored once by Creem's event id (`evt_…`), which retries keep. Events used, by Creem's names: `checkout.completed` (paid checkout), `subscription.active`, `subscription.paid` (first payment and every renewal), `subscription.scheduled_cancel`, `subscription.canceled`, `subscription.expired`, `subscription.past_due`, `subscription.unpaid`, `subscription.paused`, `subscription.trialing`, `subscription.update`, `refund.created` and `dispute.created`. Creem has no "subscription created" or "renewed" event: `subscription.active` marks the start and `subscription.paid` each renewal.
- **One payment, one order.** Orders are keyed by Creem's transaction id (`tran_…`). A first Pro payment arrives as both `checkout.completed` and `subscription.paid` with the same transaction, so it is recorded and credited once, and whichever comes second only fills in the checkout id. Creem doesn't say whether a `subscription.paid` is a renewal, so it counts as one when the paid period starts more than a day after the subscription began. A renewal whose payment carries no workspace is matched to the workspace by its subscription id. One webhook can mean two things (a renewal is a payment and a new period), so a provider may return several events, handled in order.
- **Statuses.** Scheduled cancellation keeps Pro until the period ends; `subscription.expired` (a period ended unpaid) pauses Pro until a payment succeeds; `canceled` ends it.
- **Refunds** can be made in Creem's dashboard or through the adapter's `refundOrder` (Creem's `/v1/refunds`, full refunds only). Either way `refund.created` arrives and removes the unused share of that payment's credits, never taking the balance below zero. A dispute counts as lost at once, because Creem takes the money back when it opens and sends no outcome.
- **Fees.** Creem doesn't report its fee per payment, so orders store the published 3.9% + 40¢ as an estimate (`PROVIDER_FEES`), like Polar's.
- **Invoices.** Creem's API has no per order invoice link, so a receipt link opens the buyer's Creem billing portal, which lists them all; Creem also emails each receipt.
- **Product check.** `pnpm creem:check` compares the five product ids with `src/config/plans.ts` (price, USD, one time or recurring, month or year) and prints no keys.
- **One name for the merchant of record.** The privacy policy, terms, refund policy, help, pricing FAQ, guide, footer, billing screens and the welcome email name the merchant from `MERCHANT_OF_RECORD` (now "Creem"). It is a constant rather than read from PAYMENTS_PROVIDER so server and browser always render the same words; change both together. The changelog keeps "Polar" in its old entries, since that was true when they shipped.
- **Creem's costs in the profit report.** Each Creem order's processing fee is estimated at 3.9% + 40¢. On top of that, the report adds Creem's payout fees and chargeback fees as a "payment provider" cost (in the Costs table, the CSV's COSTS section as `payment_provider`, and the SUMMARY as `payment_provider_costs`), and they count toward net profit. Payouts are estimated from the window's Creem orders: payments from the 1st to the 14th go out on the 15th, the rest on the 1st of next month; each payout costs 1% or $7, whichever is higher, and a balance under $50 waits for the next payout. Each chargeback adds $25. Creem's API reports neither its fees nor its payouts, so these are estimates from its published rates; the order columns and their format are unchanged.

## Reaching leads

- **One rule for "a way to reach them".** A channel is an email, a phone (7 digits or more), WhatsApp (a wa.me link, or a phone that reads as an international number), an Instagram or Facebook page to message, or a contact form. An address, a person's name or another kind of profile is not. The rule lives in one place (`reachChannels`), used by the Leads table, the search results, the lead page's "How to reach" line and the "Contact found" badge, so they always agree; before this, the table counted a listed phone the lead page would drop.
- **Three states, not two.** A lead is reachable (some channel), "No contact found" (the contact search ran and found nothing) or "Not checked yet". The second needs the search to have run, recorded as the business's `enrichedAt`, so a lead is never written off before Scout has looked.
- **The contact waterfall.** Free sources first, then paid ones only while nothing reachable is known: the listing the business came from, its own website (the home page the scan stored, or a plain download, plus up to two contact or team pages), its Google Maps listing (Context.dev's `google-maps` parser, matched by name and within 500 m of where it is listed), then public directory listings (a Context.dev web search for the name and city, reading only results whose title names the business: phones in the snippet, never a fax, emails that don't look like a private person's, and its Facebook or Instagram page). It stops at the first step that finds a channel. Each paid call is its own job step, so a retry never pays twice, and is recorded in usage_costs as `contacts_maps` or `contacts_directory` (1 Context.dev credit each, $0.002), against the lead.
- **No reading Facebook or Instagram pages.** The request listed the business's Facebook and Instagram pages as a step. Scout counts a known page as a way to reach the business (by message) wherever it turns up, on its listing, its site, its Maps listing or a directory, but does not scrape the pages themselves: Meta's terms forbid it and most of what they show is behind a login, which Scout never reads. Likewise WhatsApp is not a lookup: a phone in international form already opens a wa.me chat.
- **When the waterfall runs.** After a scan, for a business with a website. Right after a search, for up to 25 new businesses per search page that have no website and nothing on their listing, at Scout's cost. And when someone opens a lead that hasn't been checked, so it never waits for a credit to be spent. Results are cached on the business for 14 days, for every workspace.
- **Facebook's newer page links.** `facebook.com/p/Name-1000…/` is a business page, not a post, and now counts as a profile everywhere links are read.
- **Unreachable leads are free.** A lead whose business Scout has looked up and found no way to reach never costs a credit. If it is opened (unlocked) after that, it unlocks for free, logged as "Unlocked at no cost". If it was charged before the lookup finished (a website lead is charged when its scan is asked for, and its contacts are looked for after the scan), the credit comes back on its own as soon as the waterfall finds nothing: a +1 `adjustment` with the key `unreachable:<lead>`, so it happens once per lead, however often contacts are looked up again. The refund uses the same reach rule as the badge, so a social page or a site link still counts as a way in. The lead keeps its scan and report. Opening a no-website lead that hasn't been checked runs the lookup first, so the credit is decided on what Scout knows. `pnpm credits:refund-unreachable` (dry run by default, `--apply` to write) refunds leads charged before this rule existed.

## Contacts regression, channel first outreach and chains

- **Why many leads lost their phone.** Comparing production data with the waterfall code showed two faults, not a broken Context.dev call. The Maps step ran and found the right place with a phone, but threw it away because the name check was too strict: "Kentucky Fried Chicken" for "KFC", "Leila min Lebnen - Lagos" for "Leila Restaurant". Then the directory step found a Facebook page, and because a social page counted as reachable, the waterfall stopped there. Recorded Maps replies for KFC Adeola Odeku and Leila (Lagos) and JDS Electrical & Plumbing (Manchester) are now test fixtures, so this can't come back unnoticed.
- **A looser, still safe Maps match.** A place counts when its name matches within 500 m as before, or, within 100 m, when the names are clearly related: one is the initials of the other, or they share a distinctive word of four letters or more that isn't a common trade word or the city.
- **Stop only at a direct line.** The waterfall now stops at the first step that finds an email, phone or WhatsApp number (`hasDirectContact`). Facebook, Instagram and contact forms found on the way are kept and still count as a way to reach the business, but no longer end the search for a phone.
- **No silent failures, no stale empties.** A step that throws is reported (a warning in the logs and Sentry, tagged `contacts`) and listed in the result. If a step failed and nothing direct was found, the business is not stamped as checked, so the next open or search retries it, and no credit is refunded on an incomplete look. Results with an email or phone are kept 14 days; results without one are kept 3 days. Every result saved before the fix (`CONTACT_RULES_AT`, 25 Dec 2026 21:00 UTC) without a direct contact is treated as not checked, which busts the old empty cache without a migration. Search time checks now cover every business on the page with no email or phone, website or not.
- **Outreach opens on the best channel that exists.** Order: email, WhatsApp (or SMS), a phone call, an Instagram or Facebook message, the contact form, in person. A call comes before WhatsApp when the number can't be read as international, since wa.me needs a country code. Only channels Scout found get a tab; with no email the Email tab and its To field are gone and a note names the channel to use ("No email found for this business. Message them on Facebook instead."). Facebook and Instagram buttons copy the message and open the page's chat (`m.me/<page>`, `ig.me/m/<user>`), falling back to the page when the link can't be built. A new "Contact form" template joins the email, WhatsApp, social, call and walk in ones.
- **Chains and franchises are hidden, and free.** A maintained list (`src/config/chains.ts`: fast food, supermarkets, pharmacies, banks, phone networks, fuel, hotels, cinemas, gyms, couriers, with Nigerian, UK and US brands) names each brand's branch names and corporate domains. A business is a chain when its website is on a brand's corporate domain, when OpenStreetMap tags it with a brand that has a Wikidata entry (kept as `raw.brand`, no migration), or when its name is a listed brand. A brand that is also an everyday word (Total, Shell, Spar, Target, Three, MTN) only counts when the rest of the name is branch words or the city, so "Total Fitness Gym" stays. Chains are hidden from search results and the Leads table by default, with a "Show chains" toggle (`chains=show` in the link) and a count of what is hidden. They never use a credit: unlocking or scanning one is free ("Unlocked at no cost: a chain or franchise branch"), bulk scan costs leave them out, and the search time contact checks skip them, so Scout pays nothing for them either. Credits already spent on chain leads before this change are not refunded automatically.

## One score, one meaning

- **What was wrong.** The lead page ring was titled "Website score" but drew the scan's stored `opportunity_score`: the website need, 100 × (1 − health ÷ 100)^0.6. For El Padrino (elpadrino.ng) health is 85, so the ring said 32 and "Low priority", while the PDF said 85. The stored numbers were right; the label and the measure under it were not.
- **Website health is computed in one place.** `websiteHealth(categoryScores)` in `src/lib/scores/website-health.ts` is the weighted average of the category bars (speed 20, mobile 15, search 15, conversion 15, design 10, trust 10, accessibility 5, security 5, links 5; categories not scored are left out and the rest rescaled), 0 to 100, higher is better. The scan scorer, the lead page ring, the web report, the PDF, the templates' `{website_health}`, the AI draft prompt, the home page demo and the Opportunity breakdown all call it, always on the stored bars at render time. Nothing stores health, so old reports show the right number without a migration.
- **Opportunity stays its own number.** The lead's Opportunity Score (higher means the business needs help more) still adds website, business and reach. Its website part now comes from health through `leadSiteNeed` / `websiteNeed`, on the lead page and in rescoring, instead of from the stored scan number. Since health under 50 means a need of at least 66, worth at least 40 points, a site with low health is always at least a warm lead; a test checks every health from 0 to 49 with the weakest business and reach.
- **Labels.** "Website health" with red to green and "In good shape / Needs work / Needs attention" for the site; "Opportunity" with "Hot lead / Warm lead / Low priority" for the lead. Score badges now say which one they are to screen readers. A lead with no website shows "Website health: No website" and keeps its Opportunity ring, labelled.
- **Samples.** The example reports keep their stored `opportunityScore`, which is the website need (they have no listing or contacts to weigh). The demo now leads with their website health ring and shows the need beside it as Opportunity.
- **Backfill.** Two scores are cached: `scans.opportunity_score` and `leads.opportunity_score`. `pnpm scores:backfill` (dry run unless `--apply`) recomputes both from the stored bars. On the dev database it reports 0 of 39 scans and 0 of the leads across 430 businesses would change, because only the label was wrong. It has not been run against production.

## City autocomplete

- **Our own city list, not a geocoder.** Nominatim's usage policy forbids autocomplete, so suggestions come from GeoNames `cities5000` (every place of 5,000 people or more, CC BY 4.0, credited under the list and in the guide), loaded into Postgres by `pnpm db:seed-cities`: 64,815 cities with their region and country names, coordinates, population and up to 12 Latin alternate names. Neighbourhood codes (PPLX) and historical or abandoned places are left out.
- **Prefix keys, not trigrams.** Every name and alternate name becomes a key in `city_names` (accents stripped, lower case, punctuation to spaces, 285,507 keys), searched with `like 'key%'` on a `text_pattern_ops` btree index. A prefix index answers "starts with" exactly and in under 25 ms for two letters; trigrams would also match the middle of words, which reads as noise in a city picker.
- **Ranking.** Own name exactly as typed first, then own name starting with it, then alternate names only, each by population. An alternate name counts as exact only from four letters, so "bombay" finds Mumbai first but "man" doesn't put a village also called "Man" above Manchester. Text after a comma, or a trailing word, filters by country or region: "Manchester, NH", "manchester uk", "London, Ontario". At most 8 suggestions. "man" lists the biggest Man… cities (Manchester, England is 7th); "manch" lists both Manchesters.
- **Endpoint.** `GET /api/places?q=` needs no sign in (onboarding and later the home page use it), is limited to 120 lookups a minute per IP, caches answers by normalized text for a day on the server (`"use cache"`) and an hour in browsers and the CDN.
- **What a search runs on.** A picked city's id goes with the form (`placeId`) and the search runs on that city's coordinates, skipping the geocoder. Typed text without a pick is matched to a city only when it is exactly a city's name ("Manchester, UK"); the search then says "You typed “manchester uk”, so Scout searched Manchester, England, United Kingdom". Anything else (Texas, Lagos State, Nigeria) still goes to the geocoder, which knows regions and countries. If the city table can't be read, searches fall back to the geocoder.
- **Where it is used.** The new search form and the onboarding city step, the only two places a location is typed. The leads filters and the home page demo have no location field.
- **Production needs** `pnpm db:migrate` (migration 0026) and then `pnpm db:seed-cities` against the production database. Until the seed runs, suggestions are empty and searches use the geocoder as before.

## Hackmas launch price

- **What.** Starter shows $29 crossed out and $19, tagged "Launch price until 20 Jan 2027", on the home page, the pricing page and the in-app billing page. Checkout for Starter sends Creem the discount code from `CREEM_LAUNCH_DISCOUNT_CODE` (LAUNCH10, a $10 discount set up in Creem). No other plan gets it. Orders already record `amount_paid`, so a $19 sale shows as $19 in orders, refunds and the profit CSV, and still grants the full 100 credits.
- **One rule for page and checkout.** The offer shows only when checkout would apply it: before the deadline, with Creem as the provider, and with the code set. Without the code in Netlify the site shows $29 and charges $29.
- **Deadline.** It ends at 23:59 on 20 January 2027, Lagos time (WAT is UTC+1 all year): `endsAt` is 21 Jan 2027 00:00 +01:00. Prerendered pages read the offer through a cache that refreshes hourly, and the cards also end it in the browser at the deadline, so no page shows $19 after it. Checkout checks the time itself on every request. Setting an end date on the code in Creem as well is a good second lock.
- **Copy.** "Why $19 until 20 January?" (only while the offer runs) and "Refunds and fair use" (always) on the pricing page restate the refund policy and the credit rules as they are in code: 14 days, the unused share of what was paid, refunded credits removed, Pro cancels at period end, Creem as merchant of record; one credit per lead, free actions, unreachable and chain leads free, exports from the pipeline only and 200 a day, no sending for the user.

## Motion and visual pass on the public pages

- **CSS first.** Almost every animation is CSS keyframes, transitions or scroll-driven animations driven by a few CSS variables, animating transform and opacity only. JavaScript sets state (a step, a progress value, a paused flag) and the stylesheet animates. GSAP was not added: the pinned story needs one passive scroll listener and a sticky element, which costs nothing. Motion (already in the app) keeps the section fade-ins.
- **Every scene shows the product, with real data.** The hero globe, map pins and lead cards, the playground preview, the scroll story, the bento demos and the report deck all use the three real sample reports (Shedevr in Portland, Paul Calder Dental in Leeds, Southwood Home & Garden in Tulsa) and their stored health and Opportunity numbers, labelled Example. The playground never pretends to search the city typed: it shows the closest sample and hands the niche and city to onboarding.
- **Globe without WebGL.** A 2D canvas draws 2,376 land dots (Natural Earth 110m land, public domain, sampled once and stored as `land-dots.ts`) on an orthographic projection. Devices with 4 cores or 4 GB or less get 30 fps at 1x pixel ratio. It loads after the page is idle, draws only while on screen and the tab is visible, and stands still for reduced motion.
- **Paused off screen.** Each looping scene (`.scene`, `.bento`, `.pricing`) gets `data-paused` from `useSceneActive` (an IntersectionObserver plus the page's visibility) and its CSS animations stop.
- **Lenis** (MIT, 7 KB gzipped) smooths wheel and trackpad scrolling on the public site only. It loads after idle and never for touch screens or reduced motion. In-page links and Back glide through it, and it stops while a dialog locks the page.
- **Pricing.** Prices roll like an odometer when Pro switches period (`NumberRoll`, digit strips drawn with CSS content so the element's text stays "$49"). The Pro card's border light is a conic gradient rotated with transform and masked to a 2px ring.
- **Roast my website.** `POST /api/roast` runs the real scan pipeline and scoring on one homepage, cut down to what is free or nearly free: a direct HTML fetch, one mobile PageSpeed run (35 s cap), and the HTTPS and link checks. Context.dev renders the page only when the site blocks the direct fetch, within a shared budget of 100 credits a day ($0.20), recorded in usage_costs as `roast_scrape`. Limits: 5 roasts a day per IP, 300 a day in all. Nothing about the site is stored. The whole request is capped to fit Netlify's 60 seconds; a live roast took 33 seconds.
- **Surprises.** A 404 with a lost map pin (CSS only), confetti when a deal reaches Won in the pipeline demo, and typing "scout" outside a form field drops a shower of map pins. All of them are off for reduced motion.
- **Kept.** The step-by-step home demo (#demo) stays: it is the only place a visitor clicks through a lead's score, issues, redesign and pitch.
- **Snapshots.** `e2e/visual.spec.ts` takes a snapshot of every home section with motion and with reduced motion, plus the 404, on desktop Chrome with a frozen clock. E2E builds turn the Christmas theme off, so they don't change on 7 January. Refresh them with `--update-snapshots` after a deliberate design change.
- **Third-party material.** Lenis (MIT), Motion (MIT, already used), Natural Earth (public domain), GeoNames (CC BY 4.0, already credited). No code, layout or artwork was copied from another site.

## Leads grouped by search date

- **Sections.** The Leads page lists leads under a day header ("Today", "Yesterday", then "Tuesday, 23 December 2026") and, inside each day, one section per search: niche and city, the time it ran, how many leads it holds, and a link to the search. Days and searches run newest first. Each search folds away on its own (a button with aria-expanded); the fold is kept while the page is open, not saved. Day headers stick under the table header while scrolling (desktop) and under the top bar (phones).
- **One lead, listed once.** A business is already one lead per workspace however many searches find it (`search_results` links each search to the lead). The page lists it under the latest search that found it and the section says how many of its leads an earlier search found too. Filtering by a search now matches every search that found the lead, not only the first. Leads no search links to any more (their search was deleted) are grouped by the day they were added, as "Added without a search".
- **Dates in the visitor's time zone.** Day and time labels use the browser's time zone. The server and the first render use UTC so hydration matches, then the browser switches to its own zone (`useViewerClock`).
- **Sorting.** Inside each search, leads follow the table's sort (Opportunity first by default). Clicking a column header to sort lists every lead in one flat list; the "Group by search" toggle brings the sections back. The setting is part of the view, so it is kept in the link (`group=off`) and in saved views, and saved views from before default to grouped.

## App polish and motion

- **Hierarchy on the Leads page.** Three levels: day headers are large and bold (text-2xl) with 40px above, a divider under and a solid sticky background, and show "3 searches · 61 leads"; search headers sit indented below them in medium weight; then the leads. The space above a day header is padding, and the header sticks that much higher, so the column headers cover the space and only the label shows when it is stuck.
- **CSS, not JavaScript.** All app motion is a few shared CSS classes (`page-in`, `stagger-in`, `pop-in`, `fill-in`, `slide-up-in`, `ring-fill-in`, `chart-draw`, `card-hover`) in `globals.css`, animating transform and opacity (the score ring animates its stroke offset). Nothing runs longer than 400ms except the one time celebrations and the report building loop, which only shows while a report is made. `backwards` fill, so no animation holds a transform after it ends. With reduced motion everything becomes a 150ms fade and bars and rings show filled.
- **Pages.** A page root (`Container`, marked `data-page`) fades in and rises 6px in 180ms on navigation and when it replaces a loading skeleton; settings and admin pages do the same through a template. Pages with a drag board only fade: a card picked up mid-rise was measured in the wrong place and dropped one stage over.
- **Not on the first load.** Page fades, and the dashboard's widget stagger (`stagger-on-nav`), start from the first move to another page (`AppReady` sets `data-app-ready` in a layout effect, before that page's first paint). On a throttled phone, content starting at opacity 0 made Lighthouse wait for the main thread: mobile LCP went from 1.2s to 5.6s. With the gate it is back to 1.2s.
- **Numbers.** `CountUp` counts from 0 on first show and rolls to new values (dashboard stats, pipeline totals, billing), in 400ms, as one text node so it reads the same to tests and screen readers once settled. It uses a layout effect so client navigations never flash the final value first.
- **Search progress is real.** The steps shown are the ones discovery runs, matched to its progress values, and "found so far" is the count discovery reports in its progress messages (" · 23 found so far"), so no new column or migration was needed. Contacts are listed as what happens next, because they are looked up after the results are saved.
- **Celebrations, once.** First search done, first report sent and first deal won show a card with confetti once per workspace in this browser (localStorage). The server decides what counts as first: the workspace's earliest completed search; the first logged outreach in the workspace, for a lead with a report (reports are created automatically when a lead opens, so creating one is not "sending"); and no other deal already in a Won stage. They never block the page, close with Escape, and pause while hovered or focused.
- **Report opens.** The bell, which already refreshes every minute and on focus, slides in a toast for each new "report opened" notification with a link to the lead.
- **Kept small.** No new libraries. Confetti reuses the purchase burst; drag and drop stays on dnd-kit with a 200ms drop animation. Muted text is a step darker in light mode (about 5.7:1 on white) and lighter in dark mode. `rounded-[10px]` is now `rounded-lg` (the same 10px) everywhere.
- **Snapshots.** `e2e/app/app-visual.spec.ts` snapshots the Leads hierarchy (desktop and phone) and the dashboard, with motion and with reduced motion, in light and dark. Clock times, seeded domains, relative times and the chart's dates are masked, as they change every run.

## Outreach templates that read like a person

- **Sender identity comes from the sender profile only.** The workspace name ("James' workspace") is never used as a studio. The profile gained a role and a city (migration 0027, two nullable columns). Messages say "I'm Ada, a web designer here in Lagos" (Friendly, first name) or "My name is Ada Obi, a web designer here in Lagos" (Formal, full name). A role is preferred to a studio; "here in" is used when the sender's city matches the lead's.
- **Fallback:** with nothing saved, the intro is "I'm [first name], a [role]" from the account name, with the role taken from the onboarding answer (web designer, SEO specialist, web developer, marketing consultant), or "web designer". A profile counts as complete with a saved name plus a role or studio. Until then a warning above the send buttons quotes the intro and links to the profile.
- **Where the lead was found**, not what was searched: Google Maps for Context.dev and Google Places leads, "online" for OpenStreetMap ones (owners don't know OSM), and nothing for leads added by hand.
- **Greeting by the sender's clock:** good morning from 5:00, good afternoon from 12:00, good evening from 18:00, and "Hello" between midnight and 5:00 and on the server (the server can't know the clock). It's used in messages, direct messages and call and walk-in scripts. Emails keep "Hi" or "Dear", because they're read hours later.
- **Opt out:** WhatsApp messages, direct messages and form notes end with a polite line ("If not, no worries, I won't message again."). A plain SMS swaps it for "Reply STOP to opt out." only for businesses in the US, Canada, the UK, Australia and New Zealand, whose text message rules ask for it. Everywhere else the human line stays.
- **Tones:** every default template has a Formal and a Friendly version. Formal opens for lawyers, accountants, insurance, real estate, architects, dentists, clinics, chiropractors, physiotherapists, opticians, pharmacies, vets and funeral homes, and for finance, medical and advisory words. What was searched decides before the listing's category, so a "beauty clinic" found in a salon search stays Friendly. Edits are kept per tone. A workspace's own saved version is used in both tones, and the switch is hidden for it.
- **300 characters** applies to messages, direct messages and contact form notes, in both tones and as a US text. When a long business name, profile and report link push a message over, Scout shortens the details in this order: the intro's city (and the surname, in Formal), then where the lead was found, then a form note's portfolio link. Emails keep their 120 word rule; call and walk-in scripts are read aloud, so they have no limit.

## Quote builder

- **Where it lives:** /leads/[id]/quote, opened from a "Quote" card on the lead page ("Price this job"). Anyone can price a job; turning the quote into a proposal needs Pro or Agency, the same as proposals.
- **Pricing on the sender profile:** an hourly rate, a currency and an optional minimum project price (migration 0028). These are per person, like the rest of the profile. Until a currency is saved, it comes from the country of the city picked at onboarding (looked up in the cities table), and from US dollars when that's unknown. Scout lists 11 two-decimal currencies (USD, GBP, EUR, CAD, AUD, NZD, NGN, GHS, KES, ZAR, INR), each formatted the way its own country writes it (₦450,000, ₹1,25,000, R 980,50). Others fall back to USD.
- **One editable config** (src/config/quote.ts) holds every line item and its default hours, the pages each business type gets, the professional groups, the "busy business" review count (150), the size factor (1.25) and the range (±20%). The UI holds no numbers. These are Scout's guesses at the work, not prices: nothing in the builder shows market averages or claims what others charge.
- **Scope from the audit:** no website gives a starter site (home, about, contact) plus pages for the business type (a menu and gallery for restaurants, practice areas and team for lawyers, treatments, team and new patients for dentists), a contact form, a map and basic SEO. A scanned website gives one fix per category that isn't "good" (below 80), biggest weight first, plus online booking when the scan found none. An unscanned site gives no lines and asks for a scan.
- **Size:** law, medical and finance businesses get a formal design polish and policy pages, plus their group's page when the niche didn't list it. A matched niche decides the group before words in the listing, so a "beauty clinic" found in a salon search isn't treated as medical. 150 or more Google reviews, or more than one known location (listings sharing the website), raise the design and build lines' hours by 25% (to the half hour), and add a reviews section or a locations page. Every addition is listed under "Why this scope".
- **Totals:** hours × rate per line, unless the person types a price, which then fixes that line. The total is raised to the minimum project price when it falls short. The range is ±20% in whole units and never drops below the minimum. Each total is labelled "Suggested from your rate and the work needed. You set the final price."
- **Saved services** are workspace-wide (quote_services). With a price they're a fixed fee; without one they're priced at whoever is quoting's rate.
- **Quote to proposal** in one click: the lead goes on the pipeline if it isn't there, then its draft proposal is filled. An existing draft is updated, but a proposal already sent is never overwritten. When the minimum lifted the total, it's shared across the lines in proportion, so they add up exactly. Payment terms (none, 50% upfront and 50% on launch, or 100% upfront) open the terms with the amounts written out, followed by Scout's usual terms. The proposal takes the quote's currency, and the proposal editor and public page now show each proposal's own currency instead of always dollars. Deal values stay in dollars as before, so pipeline totals never mix currencies.

## The app on phones

- **The drawer closes on every page change** (the sidebar watches the path), on any link tapped inside it (including the page already open, which doesn't change the path), on picking a workspace, on an overlay tap, Escape, and a swipe left of 60px or more (a mostly vertical swipe scrolls instead). While open the page can't scroll. On close, focus goes back to the menu button. It slides in 200ms; with reduced motion it appears at once. Desktop is unchanged.
- **Only under 768px.** Every change below is behind `md:` classes or one `@media (max-width: 767.98px)` block in globals.css, scoped to pages with the app shell (and the menus they open), so desktop and the marketing site are unchanged.
- **Slim header:** menu, logo, search, the bell and the avatar. Credits (with the meter), the theme (Light, Dark, System) and, in season, falling snow move into the account menu. The Christmas light strip is hidden on phones. The header is 56px plus the iPhone's top safe area.
- **Type and targets:** body text 15px and labels 13px, done by raising the `--text-sm` and `--text-xs` variables for the app on phones rather than editing every component. Buttons, inputs, selects, menu items and sidebar items are at least 44px tall, and icon buttons 44px square, through `min-height` and `min-width`, so nothing is ever made smaller. The quiet scan button in a lead card keeps its 44px target with negative margins, so it doesn't make its line taller. Pages have 16px side margins and 24px between sections.
- **Lead cards:** the name (one line) with one status, picked in this order: Chain, Off niche, Contact found, No contact (none before the contact search has run). Then the Opportunity Score with website health, or "No website". Then category, city and rating. Then up to three 44px buttons: Call, WhatsApp, Email. Health comes from the latest completed scan's bars, the same number as the lead page and report. The numbers come from the same contacts and rules as the lead page: a WhatsApp link's number first, then a phone that parses as international. A business with no website that isn't unlocked offers only its listed phone, the same as before. The domain and the channel icons stay on the lead page. Cards have 16px padding and 12px between them.
- **Dashboard:** stat cards get 20px padding and larger numbers. Activity rows are at least 44px, with the time on its own line.
- **Lead page:** a bar pinned to the bottom, above the home indicator, with WhatsApp, Call and Add to pipeline (Pipeline once added). WhatsApp and Call are left out for a business on the do not contact list, and WhatsApp for a locked lead.
- **Safe areas:** the viewport covers the whole screen (`viewport-fit=cover`). The header pads for the top inset, the lead page bar and page bottoms for the bottom inset, and the body for the side insets in landscape.
- **Snapshots:** `e2e/app/mobile-layout.spec.ts` checks the header, cards, tap sizes, text sizes and the lead page bar at 390px. It snapshots Leads, a lead page, the dashboard and the open account menu, in light and dark.

## One rule for "can this website be scanned"

- **The bug:** in tests, unscanned leads with a website said "These leads have no website to scan." Seeded businesses use `.example` domains, which aren't public web domains, so the scanner refused them, while the Leads page, search results and lead page showed a Scan button (or started a scan) for any stored website.
- **Production:** discovery stores a website only together with its public domain, from the same function, so a production business can't be in that state today. The dev database had 0 of 704 websites that would fail. What made it possible was two different rules, so they are now one.
- **The fix:** `scanTarget({ domain, website })` in src/lib/domain.ts is the rule for every surface: the scan request, the Scan buttons on the Leads page, the phone cards, search results and their "Scan all", the bulk bar, and the lead page's first scan. A website stored without its domain is scanned under the domain worked out from it. A website that can't be scanned shows "Can't scan" (or, on the lead page, "Scout can't scan this website… No credit was used") instead of a scan that fails, and the scan action names the reason, one lead or several.
- **Tests:** seeds can opt into public `.com` websites with the `scout-e2e-` prefix (`scannableSites`), cleaned up with the other seeded businesses. Offline scans read recordings, so those sites are never contacted.

## A failed settings save keeps what was typed

- **Why it lost input:** React resets a form once its action finishes, even when the save fails, so uncontrolled fields went back to the saved values.
- **The fix:** settings actions hand back what was sent with every failure (`keepValues` in src/lib/action-result.ts: text fields only, no files, none of React's hidden fields). Each form refills from it through `useFormValues`, which also keys the form on what was sent, so selects, checkboxes and switches start again from it too. Errors still show under the field that failed, which is marked invalid; a failure that isn't about one field shows as a toast.
- **Forms covered:** the sender profile (with pricing), profile, workspace name, pitch details, report call to action, white label, team invites, template editor and do not contact. Notification switches save one at a time, and billing and sign-in methods have no typed fields, so they need nothing.

## Outreach never offers the website for free

- **Why:** "a free mockup" read as building the site for free. Every template, in both tones, now calls the mockup a quick preview ("I can put together a quick mockup so you can see what a site could look like. If you like it, I'd build it for you.") and the audit a short review. No cold template uses the word "free" at all; a test fills every template for a lead with no website, with a report and without one, and fails on it.
- **Reply: they answered** is a new template on the Email and WhatsApp or SMS tabs, recommended once the latest outreach logged on that channel is marked replied. It's the one place "free" appears, and only as "The mockup is free" or "The review is free", followed by the website (or the fixes) as a paid project, the price once the sender knows what's needed, one question about what they need and a short call. The WhatsApp version stays under 300 characters, with shorter wording Scout falls back to when it runs long.
- **Opt out in a reply:** the lead wrote first, so a reply ends with "No pressure either way" (Formal: "No obligation either way") instead of "I won't message again". Cold messages keep the polite opt out, and a US, Canadian, UK, Australian or New Zealand text still gets the STOP line.
- **AI prompts** (for when AI is on) get the same rule: a mockup or audit is a preview, the website or fixes are a paid project, never offered for free.

## Audit findings say what Scout saw

- **Why:** the Shedevr Dessert Elegance sample said "No contact form", but its "Contact us" and "Request catering" forms are on /s/order. Scout read the homepage only.
- **Key pages:** before reporting no contact form, tap to call, booking, ordering or quotes, a scan reads the key pages the homepage links to: contact, order, book, quote, menu and services, matched on the path or the link's words, one of each kind first. That's at most 4 more pages, so 5 in all, same site only (a page that redirects off the site doesn't count), and it stops once everything has been found. Booking, ordering and quotes are each a way to buy, so finding one is enough.
- **robots.txt:** Scout reads it first and follows the group for its own name (ScoutScan) or else "*", with the longest matching rule winning. A disallowed page is never fetched and is reported as unread. Scout waits the Crawl-delay between pages, up to 10 seconds; a site that asks for longer gets no extra pages read.
- **Cost:** a plain download comes first, which is free. Only a page with under 80 words and no form (one drawn by scripts) is rendered by Context.dev, at 1 credit, recorded as scan_key_page. Square Online's forms and ordering are also read from the page data it embeds, so they're found without a render. Only what was found is kept, not the pages.
- **Wording:** something on another page is "not on the homepage", and the finding names that page (low severity, medium for tap to call). Something Scout couldn't read is "not found on the homepage", naming the unread page. Something far down the homepage on a phone is "only visible after scrolling on phones" (tap to call and booking, ordering or quote buttons; a contact form near the bottom is normal). "No … found" is used only when no page read has it, and it names the pages Scout checked. Each report, its PDF and the sample reports show "Pages checked: the homepage and /s/order".
- **Below the fold:** Scout has the rendered page but no layout, so src/server/scan/html/fold.ts lays it out roughly as a 390 × 844 phone would: one column, text wrapped at about 40 characters, images scaled to the width. It errs high: the header, its menu included, and pinned bars count as the first screen, menus take no space, and sliders count as one slide. Scout only says "after scrolling" past 1.25 screens (1,055px).
- **Online ordering** ("Order now", /order, /s/order, /shop, Toast, ChowNow, Square and others) now counts as a way to buy, so a bakery or a shop is no longer told it has no online booking.
- **Samples re-checked** on December 30, 2026, by reading each site's homepage and key pages, and their emails corrected to match:
  - **Shedevr:** "No contact form" becomes "Contact form not on the homepage" (on /s/order). "No online booking or quotes" is dropped, because the homepage's "Order now" goes to online ordering. No tap to call was found on either page. Conversion goes from 25 to 65, health from 67 to 73.
  - **Southwood:** "Phone number is not tappable" becomes "Tap to call not on the homepage" (on /contact-us/). "No online booking or quotes" is dropped, because the site has an online shop. Health goes from 77 to 81.
  - **Paul Calder Dental:** the homepage is "Website Under Construction", shows the number and email as plain text and links to no key pages, so its three findings stand, reworded.
  - **The homepage demo** uses these samples.
- **Old scans** keep their findings. Rescored or shown, a scan from before this knows only whether a contact page was linked, so its report says "Pages checked: the homepage".

## Faster sign in, sign out and app pages

- **Measured on production first** (December 30, 2026), as time spent on the server after taking out the network: the login page 416ms, a signed out /overview redirect 164ms, a session check with no cookie 286ms, Google sign in start 278ms, sign out 303ms. Magic link sign in wasn't run, as it sends a real email. Pages that read the database also waited on two things outside the code:
  - **Neon scale to zero:** the free plan suspends the database after about 5 minutes idle. The first request after that took 5.3s instead of about 1.5s, so waking costs about 3.5s. Keeping it awake (0.25 CU around the clock is about 182 CU hours a month) needs a paid Neon plan, so the plan is unchanged.
  - **Region:** Netlify functions run in us-east-1 while the database is in us-east-2, which adds a few milliseconds to every query. The functions region has to be changed in Netlify's settings; the API refused it.
- **Middleware** only reads the session cookie and never the database. A unit test follows every file src/proxy.ts loads at runtime and fails if one is the database client, the auth server or anything under src/server.
- **Sessions:** Better Auth's cookie cache (5 minutes) was already on, so most requests don't read the session from the database.
- **Pooled connections:** the app warns in production when DATABASE_URL isn't Neon's pooled (-pooler) host. Migrations (drizzle.config.ts) always use the direct host, worked out from the same URL.
- **Queries run together:** the workspace lookup, the Leads page, the lead page (eight reads at once instead of about six rounds) and the dashboard's credit summary, read once per request instead of twice. Leads loads searches for the leads it shows only, and the public report reads only the columns it shows. A new index on leads (workspace, created) backs the Leads list (migration 0029).
- **Sign out** is one form post to /sign-out. It ends the session and answers with the login page and cleared cookies in the same response, so nothing waits on the browser first. It only accepts posts from Scout itself. The menu item shows "Signing out…" at once.
- **Loading states and prefetching:** the login buttons already show a spinner. Every app page has a loading skeleton, and links to app pages prefetch by default (none turn it off).

## WhatsApp only when it's likely to work

- **Why:** Scout showed a WhatsApp button for every phone it could put in international form, so leads in Austin, Texas offered WhatsApp for office landlines. Most US and Canadian business numbers aren't on WhatsApp.
- **Three levels** (src/lib/leads/whatsapp.ts):
  - **Confirmed:** the business publishes WhatsApp: a wa.me or api.whatsapp.com link on its site, or WhatsApp on its listing (OpenStreetMap's contact:whatsapp, or a WhatsApp link among the listing's or site's social links). A phone with the same number is confirmed too. The lead page says where it was found, for example "WhatsApp found on its website (example.com/contact)". Google's Places data has no WhatsApp field and Scout never reads Facebook pages (they're behind a login), so those count only when the link reaches Scout through the listing or the site.
  - **Possible:** a mobile number, by libphonenumber's full metadata for the lead's country, in a country where small businesses commonly take WhatsApp (src/config/whatsapp.ts: much of Africa, Latin America, Western Europe including the UK, the Gulf and South Asia). The lead page says "WhatsApp may work, not confirmed", Call is the main button and WhatsApp is a "Try WhatsApp" button beside it. Lead cards and the phone action bar show Call only.
  - **Call only:** landlines, toll free, shared cost, VoIP, personal and other office numbers, numbers libphonenumber can't tell apart (every US and Canadian number), and mobiles in countries where WhatsApp is rarely used for business. No WhatsApp button. A landline, toll free or VoIP number also gets no SMS tab, since it can't take texts.
- **No lookups:** Scout never asks an outside service whether a number is on WhatsApp; unofficial checkers break WhatsApp's terms. The level is worked out from the contacts when a page loads, so it's never stale and nothing new is stored. The full phone metadata only loads on the server.
- **Default channel:** after a lead is unlocked, the outreach panel and the outreach log's "How" both start on confirmed WhatsApp, then email, then a call, then a social message, the contact form or a visit. Email is never the default without an email. The user can pick any other channel.
- **Call script:** a short opener, why you're calling (the lead's top issue from the scan, or that Scout found no website), a question about how new customers find them, the offer, asking for a 15 minute call or meeting, and answers for the price, "send me an email" and "not interested", in both tones and filled from the sender profile. The walk in script gets the same reason line.
- **Existing leads:** `pnpm whatsapp:recheck` reports every active lead under the old and new rules, by country, and writes nothing. `--apply` also deletes saved WhatsApp contacts whose number isn't a valid phone number, and refuses a us-east-2 (production) database unless `--production` is given too. On the dev database it found that 413 of 441 leads used to show a WhatsApp button. Now 3 are confirmed, 18 possible and 420 call only (all 303 US leads among them).

## A mockup once the lead shows interest

- **Why:** a mockup is the quick preview the outreach templates promise, but making one for every lead before they reply is wasted effort. Scout promotes it only once the lead is talking.
- **When it's promoted:** the deal is in Replied, Meeting or Proposal, or the outreach log records Replied or Meeting booked (src/lib/mockups/interest.ts). Won and Lost deals don't get it. The lead page shows a "They're interested" box with Create mockup, and the pipeline card shows a Create mockup link under the card (beside it, not inside, since the card itself is a button). The card works out the step from the column it's in, so dragging it to Replied shows the link straight away. Before a reply the mockup is only in the lead page's "More actions" menu.
- **What it's made from:**
  - A lead with a website: its redesign preview's copy (the latest report's, or Scout's template copy), in its brand color.
  - A lead with no website: an "Example design" homepage from the listing only: name, category, city, address, phone, hours, rating and photo. What makes them special, their services and an about line are bracketed placeholders with a dashed outline. The reviews section shows the listing's rating number and a placeholder for real reviews, never review text. No prices.
  - The layout and colors suit the kind of business (food, beauty, health, trades, professional, fitness, retail or general), matched from the category and niche.
  - Discovery now keeps a listing's opening hours and photo (Google's hours and image, OpenStreetMap's opening_hours) so new leads have them. Older leads show placeholders there.
- **Editing and sharing:** the headline, the line under it, the button, both colors, which sections show and their order, the services and the about text. Sharing gives a public link (/m/slug, noindex, with an "Example design, not a live website" banner) or a PDF made fresh on each download (rate limited). Each share saves the mockup and adds a "Shared the mockup link" or "as a PDF" entry to the outreach log. The new "Mockup: share the link" email and message templates fill the link in.
- **After sharing:** Scout suggests Move to Proposal (it never moves a deal backwards) and Price this job, which opens the quote builder.
- **Storage:** one mockup per lead in a new mockups table (migration 0030_mockups) with its content and a copy of the listing facts taken when it was made, so the shared page stays the same if the lead changes.

## Back returns to the same spot in a list

- **Why:** opening a lead from Leads and going back landed at the top. Two causes. Next.js keeps a page's state when you go back, but not the window's scroll. And when the page you visited refreshed itself, as a lead page does after building its brand kit, report or contacts, Next.js finished the Back to a filtered Leads URL with a full page load. Leads writes its filters into the URL with the native history API, and Next.js keeps the history entry as if the search were empty, so the refetch doesn't match and it falls back to loading the page. That full load is also why Back felt slow there.
- **How it works** (src/hooks/use-return-position.ts, src/lib/navigation/return-position.ts):
  - When an in-app link leaves the list (or the page is hidden some other way), Scout saves the window scroll, inner scrollers marked `data-return-scroll`, the item clicked (`data-return-id`) and state kept outside the URL, such as folded search sections. It's saved per tab in sessionStorage, one entry per list.
  - Filters, sort, search text and the saved view are already in the URL, so Back brings them along.
  - On return, it restores the folded sections first and scrolls once those rows have rendered. Both steps run before the browser paints, so nothing jumps. If the screen size changed and the lead is off screen, it's scrolled to the middle. The lead gets a 2.4 second brand tint and a bar on its edge (held without motion when reduced motion is on), and keyboard focus moves to its link.
- **Telling a return from a fresh visit:** Next.js's `router.bfcacheId` stays the same for back and forward and changes on a fresh visit, so opening Leads from the sidebar starts at the top. For a Back that ends in a full page load, the navigation tracker notes where each Back went (for 20 seconds, cleared by the next link click), and a page the browser itself loaded by going back counts too. Every page load numbers its visits from the start, so straight after a load a matching visit id alone doesn't count.
- **Where it applies:** Leads (table and phone cards, grouped by day and search or as a sorted flat list), Searches, the pipeline board (its sideways scroll and each column's scroll, with the deal highlighted; the deal sheet closes when you leave, so Back shows the board), and the notifications list, which reopens at the same scroll with the notification you opened highlighted. Leads loads all its rows at once (there's no pagination or infinite scroll), so restoring after the first render covers every row.
- **Not done:** rewriting Next.js's internal history state so the filtered Back never needs the full load. It would mean writing the router's private fields, which would break silently on an upgrade.
