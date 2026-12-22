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
