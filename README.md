<div align="center">
  <img src="docs/logo.svg" width="120" height="120" alt="Lead Radar AI logo" />

  # Lead Radar AI

  **Find local businesses that need marketing help — before your competitors do.**

  [![CI](https://github.com/Rob4391/lead_radar_ai/actions/workflows/ci-prisma-backend.yml/badge.svg)](https://github.com/Rob4391/lead_radar_ai/actions/workflows/ci-prisma-backend.yml)
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
  [Licenses and credits](#licenses-and-credits)
  [![Node](https://img.shields.io/badge/node-20.x-339933?logo=node.js&logoColor=white)](backend/package.json)
  [![Next.js](https://img.shields.io/badge/frontend-Next.js%2016-black?logo=next.js)](frontend/package.json)
  [![NestJS](https://img.shields.io/badge/backend-NestJS%2010-E0234E?logo=nestjs&logoColor=white)](backend/package.json)
</div>

---

Lead Radar searches a city + category (e.g. *"Ahmedabad" + "Dentist"*), pulls every matching business from Google Places, scores each one on how weak its online presence is, and can write a cold email / LinkedIn message / WhatsApp message for it. No website and few reviews? That's a hot lead. Strong site, tons of reviews, active social? Skip it. Built for digital marketing, SEO, and web dev agencies who need a steady pipeline of Indian local-business prospects — not another expensive, US-focused tool like Apollo or ZoomInfo.

---

## How scoring works <img src="https://cdn.betterttv.net/emote/5d38aaa592fc550c2d5996b8/2x.gif" width="24" height="24" alt="" />

Every lead gets an **Opportunity Score (0–100)** — higher means an easier sale:

| Signal | Points |
|---|---|
| No website | +40 |
| Fewer than 10 reviews | +30 |
| 10–49 reviews | +15 |
| No Instagram presence | +15 |
| No Facebook presence | +15 |

```
100 = no website + few reviews + no social presence   → call them today
 20 = solid site + reviews + active socials            → skip
```

Implementation: [`backend/src/scoring.ts`](backend/src/scoring.ts) · unit tests: [`backend/src/scoring.spec.ts`](backend/src/scoring.spec.ts).

---

## Online Presence Audit <img src="https://cdn.betterttv.net/emote/5d7eefb7c0652668c9e4d394/2x.gif" width="24" height="24" alt="" />

`POST /leads/:id/audit` checks a lead's actual website for concrete, pitchable problems — all free, no headless browser:

| Check | How |
|---|---|
| Website age | Wayback Machine's `available` API (earliest snapshot on record) |
| Mobile-friendly | Regex for a `<meta name="viewport">` tag on the homepage |
| Slow load | Google PageSpeed Insights (optional — skipped if `PAGESPEED_API_KEY` isn't set) |
| Broken links | Plain HTTP `HEAD` requests against up to 5 internal links |

Results cache on the `Lead` row (`auditedAt` + the individual fields); pass `?force=true` to re-run. Implementation: [`backend/src/audit/`](backend/src/audit/).

Broken-link findings show each URL whose HEAD check failed, the page where it was found, and the HTTP status when available. Re-audit older cached findings to populate these details.

Use **Website audit issue** on the search results page to find audited leads with broken links, a failed mobile-friendly check, an older website, or slow load. New audit results update the filter immediately. CSV export includes all search results.

---

## Architecture

```mermaid
flowchart LR
    user(["Agency user"])

    subgraph FE["Frontend · Next.js"]
        ui["Web app"]
        proxy["API proxy<br/>/api/proxy/*"]
    end

    subgraph BE["Backend · NestJS"]
        guard{{"ApiKeyGuard<br/>Clerk token or x-api-key"}}
        api["REST API<br/>leads · audit · outreach<br/>proposals · lists · billing"]
        worker["Lead collection worker"]
    end

    subgraph DATA["Data"]
        redis[("Redis<br/>Bull job queue")]
        pg[("PostgreSQL<br/>via Prisma")]
    end

    subgraph EXT["External services"]
        clerk["Clerk<br/>auth"]
        places["Google Places API"]
        web["Wayback Machine · PageSpeed<br/>lead websites"]
        llm["LLM<br/>Ollama or Anthropic"]
        rzp["Razorpay"]
    end

    user --> ui
    ui -. "sign in" .-> clerk
    ui --> proxy
    proxy -- "Bearer token" --> guard
    guard -. "verify" .-> clerk
    guard --> api
    api -- "enqueue search" --> redis
    redis --> worker
    worker -- "fetch businesses" --> places
    worker -- "score + upsert" --> pg
    api --> pg
    api -- "website audit" --> web
    api -- "outreach + proposals" --> llm
    api -- "orders" --> rzp
    rzp -. "payment webhook" .-> api

    classDef store fill:#eef4ff,stroke:#4a6fa5,color:#1b2a41
    classDef ext fill:#f6f6f6,stroke:#999,color:#333,stroke-dasharray:4 3
    class redis,pg store
    class clerk,places,web,llm,rzp ext
```

A search enqueues a collection job in Redis. The worker fetches businesses from Google Places, computes an opportunity score for each, and upserts them into Postgres. The frontend polls the job until it's done, then renders the results and offers a CSV export. Audits, AI outreach and proposals, and billing run directly through the REST API. Every request from the frontend goes through the Next.js proxy, which attaches the user's Clerk token. CI and admin scripts use `x-api-key` instead.

---

## Quickstart (Docker Compose)

```bash
git clone https://github.com/Rob4391/lead_radar_ai.git
cd lead_radar_ai
cp backend/.env.example backend/.env   # fill in CLERK_SECRET_KEY + GOOGLE_PLACES_API_KEY
```

Create `frontend/.env`:

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

```bash
docker compose up
```

- Frontend → http://localhost:3000
- Backend → http://localhost:3001

### Manual setup (no Docker)

```bash
# Postgres + Redis running locally, then:
cd backend && npm install
npx prisma generate && npx prisma db push
npm run dev            # http://localhost:3001

cd ../frontend && npm install
npm run dev             # http://localhost:3000
```

---

## API

Every route requires auth (see [Auth model](#auth-model)). What a caller can do depends on *who* they are:

**Shared lead data** — a signed-in user (`Authorization: Bearer <Clerk token>`) or the admin key:

```bash
# Kick off a search — returns cached leads instantly, or a jobId to poll
curl -X POST localhost:3001/leads/collect \
  -H "Authorization: Bearer $TOKEN" -H "content-type: application/json" \
  -d '{"city": "Ahmedabad", "category": "Dentist"}'

# Poll job status
curl localhost:3001/leads/collect-status/42 -H "Authorization: Bearer $TOKEN"

# Export as CSV (includes your own outreach columns when called as a user)
curl "localhost:3001/leads/export?city=Ahmedabad&category=Dentist" \
  -H "Authorization: Bearer $TOKEN" -o leads.csv

# Audit a lead's website (cached and shared; add ?force=true to re-audit)
curl -X POST localhost:3001/leads/17/audit -H "Authorization: Bearer $TOKEN"

# Get a lead's top 2-3 local competitors, ranked by strongest online presence
curl localhost:3001/leads/17/competitors -H "Authorization: Bearer $TOKEN"
```

**Your own work on a lead** — signed-in user only. Each agency's outreach, proposals, status and notes are private to that agency; the admin key gets a 403 here:

```bash
# Generate outreach messages (cached per user; ?force=true regenerates,
# ?language=hindi|gujarati|tamil|marathi generates in another language)
curl -X POST localhost:3001/leads/17/outreach -H "Authorization: Bearer $TOKEN"

# Generate a scope + pricing proposal (cached per user; ?force=true regenerates)
curl -X POST localhost:3001/leads/17/proposal -H "Authorization: Bearer $TOKEN"

# Update your pipeline status (NEW/CONTACTED/REPLIED/WON/LOST) and notes
curl -X PATCH localhost:3001/leads/17/status -H "Authorization: Bearer $TOKEN" \
  -H "content-type: application/json" -d '{"status": "CONTACTED", "notes": "Left voicemail"}'

# Lists
curl -X POST localhost:3001/lists -H "Authorization: Bearer $TOKEN" \
  -H "content-type: application/json" -d '{"name": "Q4 Hot Leads"}'
curl localhost:3001/lists -H "Authorization: Bearer $TOKEN"
curl -X POST localhost:3001/lists/1/leads -H "Authorization: Bearer $TOKEN" \
  -H "content-type: application/json" -d '{"leadId": 17}'
```

**Admin tooling** — `x-api-key: $ADMIN_API_KEY` only:

```bash
# Insert a lead by hand (normal leads come from Google Places)
curl -X POST localhost:3001/leads -H "x-api-key: $ADMIN_API_KEY" \
  -H "content-type: application/json" -d '{"name": "Test Biz", "website": "https://example.com"}'

# Recompute opportunity scores for a city/category
curl -X POST localhost:3001/leads/score -H "x-api-key: $ADMIN_API_KEY" \
  -H "content-type: application/json" -d '{"city": "Ahmedabad", "category": "Dentist"}'
```

`GET /billing/plans` is public. From the browser, the frontend never touches `ADMIN_API_KEY` — it signs requests with the logged-in user's Clerk session token automatically via `/api/proxy/*`.

Request bodies are validated (unknown fields, missing fields, over-long values and non-numeric ids get a `400`), and routes are rate-limited per user: 120/min by default, 30/min for audits, 10/min for outreach, proposals and new searches (`429` when exceeded).

---

## Auth model

Every route is guarded by `ApiKeyGuard` ([`backend/src/api-key.guard.ts`](backend/src/api-key.guard.ts)), which accepts either:

1. **A Clerk session token** — `Authorization: Bearer <token>`, verified server-side against `CLERK_SECRET_KEY`. This is what the frontend sends automatically for signed-in users.
2. **`x-api-key: <ADMIN_API_KEY>`** — for internal scripts, seeding and CI, where there's no logged-in user. Compared in constant time, and **ignored when `NODE_ENV=production`** unless `ENABLE_ADMIN_API_KEY=true` is set. It sees shared lead data only, never any user's private work.

**Data ownership:** a lead's business facts (name, phone, website, reviews, score) and its audit results are shared — they're public information, and one Google Places lookup or audit serves everyone. Everything a user *does* with a lead (outreach, proposals, status, notes, lists) is stored per user and never visible to other users.

**Website audit safety:** the audit fetches lead websites server-side, so it refuses any URL that resolves to a private, loopback, link-local or cloud-metadata address (checked again at connect time and on every redirect), and only allows http(s) on standard ports.

On the frontend, `middleware.ts` enforces sign-in on `/search`, `/pricing`, `/lists` and `/api/proxy/*` — an anonymous visitor is redirected to sign-in before ever reaching a lead. The backend also sends standard security headers (helmet) and only allows CORS from `FRONTEND_ORIGIN`.

---

## Billing

### India beta plans

The pricing page offers two plans in INR. Cached results do not count toward the search allowance.

| Plan | Price per 30 days | New searches per 30 days |
|---|---|---:|
| Free | ₹0 | 10 |
| Freelancer | ₹599 | 50 |

Each fresh search can return up to 20 business listings. **Free** is granted automatically on first use, requires no payment card, and refreshes every 30 days. **Freelancer** is a one-time payment for 30 days and expires unless purchased again. Existing Starter, Growth, and Agency plans keep their original allowances and expiry dates. Previously issued orders for those plans retain their original verification price.

Run `prisma migrate deploy` before starting the updated backend so the database can store Freelancer subscriptions and payments. `GET /billing/plans` lists both beta plans, with `purchasable` set to `false` for Free.

Checkout for the paid tiers runs through Razorpay in **test mode** (free — no KYC or real payment method needed to build/test against it). Flow: `/pricing` → `POST /billing/checkout` creates a Razorpay order → Razorpay's Checkout widget collects a (fake, in test mode) payment → the client posts the result to `POST /billing/verify`, which checks the HMAC signature server-side and activates the plan for 30 days. What was bought, and for whom, is read from the Razorpay order itself (checkout records the plan and customer on the order) — never from the browser — so a payment for one plan can't be verified as a pricier one, or for another account.

This is intentionally *not* Razorpay's native recurring Subscriptions API — each successful payment buys a flat 30-day period with no auto-renewal. Simpler to build and test; upgrading to real recurring billing later is a contained change in [`backend/src/billing/`](backend/src/billing/).

`POST /billing/webhook` verifies Razorpay's signature and **also activates the plan** on `order.paid` / `payment.captured`, so a customer who pays and closes the tab before the redirect still gets upgraded. Each order activates a plan **at most once** (a `Payment` row with a unique order id), so the webhook and `/billing/verify` can both arrive safely, and replaying an old payment can't renew a plan for free. To use it in production, add a webhook in the Razorpay dashboard pointing at `https://<your-domain>/billing/webhook` and set its secret as `RAZORPAY_WEBHOOK_SECRET`.

---

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | backend | Postgres connection string |
| `CLERK_SECRET_KEY` | backend, frontend | Verifies/generates Clerk session tokens |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | frontend | Clerk client SDK |
| `ADMIN_API_KEY` | backend | Admin key for scripts/CI (shared data only) |
| `ENABLE_ADMIN_API_KEY` | backend | Set to `true` to allow the admin key when `NODE_ENV=production` (off by default) |
| `FRONTEND_ORIGIN` | backend | Comma-separated origins allowed by CORS (default `http://localhost:3000`) |
| `GOOGLE_PLACES_API_KEY` | backend | Lead collection source |
| `REDIS_URL` | backend | Bull job queue |
| `LLM_PROVIDER` | backend | `ollama` (default, free/local) or `anthropic` |
| `OLLAMA_BASE_URL` / `OLLAMA_MODEL` | backend | Ollama endpoint (default `localhost:11434`) / model (default `qwen2.5:1.5b`) |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | backend | Only used when `LLM_PROVIDER=anthropic` (paid API, default `claude-sonnet-5`) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | backend | Billing checkout (free test-mode keys) |
| `RAZORPAY_WEBHOOK_SECRET` | backend | Verifies `POST /billing/webhook` signatures (set when the webhook is created in the Razorpay dashboard) |
| `PAGESPEED_API_KEY` | backend | Optional — enables the audit's slow-load check via Google PageSpeed Insights |
| `BACKEND_URL` | frontend | Where `/api/proxy/*` forwards requests |
| `NEXT_PUBLIC_GOOGLE_SHEETS_CLIENT_ID` | frontend | Optional Google OAuth web client ID for Sheets export |

### Google Sheets export setup <img src="https://cdn.betterttv.net/emote/59f06613ba7cdd47e9a4cad2/2x.gif" width="24" height="24" alt="" />

Enable the Google Sheets API in the Google Cloud project that owns the OAuth client. Configure the OAuth consent screen and create a **Web application** client. Add `http://localhost:3000` to its authorized JavaScript origins for local testing, and add your Google account as a test user if the consent screen is in external testing mode. Add the client ID to `frontend/.env.local` as `NEXT_PUBLIC_GOOGLE_SHEETS_CLIENT_ID`, then restart the frontend.

From search results, select **Export to Google Sheets**, approve access, and select **Open spreadsheet**. Each export creates a spreadsheet in the selected Google account with all results for that city and category, including your own outreach drafts. An audit filter only changes which leads are visible on the page. The export requests Google's per-file `drive.file` scope.

See [`backend/.env.example`](backend/.env.example).

---

## Tests

```bash
cd backend && npm test        # scoring, CSV, auth guard, audit + SSRF guard, outreach, proposals, billing, per-user data
cd frontend && npx tsc --noEmit   # typecheck
```

CI runs both on every push/PR to `main` — see [`.github/workflows/ci-prisma-backend.yml`](.github/workflows/ci-prisma-backend.yml).

---

## Roadmap

<img src="https://cdn.betterttv.net/emote/5d38aaa592fc550c2d5996b8/2x.gif" width="24" height="24" alt="" /> **75% complete** · 9 of 12 weeks done

`█████████░░░` **3 weeks remaining** · Week 10 is in progress.

- [x] **Week 1** — Landing page, auth, search UI, database
- [x] **Week 2** — Data collection pipeline, lead database
- [x] **Week 3** — Opportunity scoring, CSV export
- [x] **Week 4** — AI outreach message generator (cold email / LinkedIn / WhatsApp, free via local Ollama or Claude), Razorpay billing with monthly search limits
- [x] **Week 5** — Online Presence Audit (website age, mobile-friendliness, broken links), WhatsApp click-to-chat deep-link
- [x] **Week 6** — Competitor benchmarking (top 2-3 local competitors per lead), Proposal Generator (AI scope + pricing proposal, built on Week 5's audit findings)
- [x] **Week 7** — Multi-language outreach (Hindi/Gujarati/Tamil/Marathi), Lead status tracking (New/Contacted/Replied/Won/Lost + notes), Lead Lists (save leads into named, persistent lists), UI polish pass
- [x] **Week 8** — Security & data isolation: per-user outreach/proposals/status/notes, SSRF-safe website audit, input validation, per-user rate limits, security headers, locked CORS, production-safe admin key, billing fixes (plan read from the order, replay-proof activation, webhook activation)
- [x] **Week 9** — Google ratings, contact discovery, audit filters, and Sheets export.
- [ ] **Week 10** — Homepage demo with sample results and CSV export, India city picker with recent searches and spelling suggestions, and light/dark themes. Finalize Free and Freelancer pricing, FAQ, support links, and terms and privacy pages.
- [ ] **Week 11** — Prioritize follow-up reminders if beta users need help tracking outreach. Add team accounts when customers need a shared pipeline.
- [ ] **Week 12** — Deploy Lead Radar to production on Google Cloud in Mumbai. Add error tracking, complete the NestJS and Clerk upgrades, and verify the full workflow before public launch.
  - [ ] **Hosting and background jobs** — Deploy Next.js and NestJS on Cloud Run and PostgreSQL on Cloud SQL with backups. Move search and audit jobs from Bull and Redis to Cloud Tasks so Cloud Run can scale to zero. Verify job retries and database recovery before launch.
  - [ ] **AI and integrations** — Use Gemini 4 Neon for outreach and proposals through Google Cloud's global model endpoint. Authenticate with the backend's Cloud Run service account. Configure Google Places, Clerk, Google Sheets export, and Razorpay test checkout for the hosted environment.
  - [ ] **Domain and business email** — Buy one standard `.in` or `.com` domain and check its annual renewal price. Route the branded app hostname to Cloud Run through a Cloudflare Worker. Set up one Google Workspace inbox with `hello@`, `sales@`, and `support@` aliases for manual follow-ups and support.
  - [ ] **Launch budget** — Plan for about ₹1,500/month for GCP at zero clients. Allow ₹800–₹1,300/year for the domain and ₹190–₹640/month for one mailbox. At 100 generations, budget about ₹118 including GST for Neon if it is outside the hosting estimate. Set billing alerts and track Places requests and AI usage after launch.
  - [ ] **Launch checks** — Verify HTTPS, Clerk sign-in, lead search, audits, outreach and proposals, CSV and Sheets exports, and live checkout on the branded URL. Register the branded HTTPS origin for Sheets OAuth and confirm replies reach the business inbox before launch.
- [ ] **Public launch** — Publish Lead Radar after production verification is complete.

---

## Licenses and credits

| Material | Copyright and license |
| --- | --- |
| Lead Radar AI code and documentation | Copyright © 2026, as stated in the [MIT license](LICENSE). |
| India city and town dataset | Copyright © 2026 Kalyan Gupta. Adapted from [Indian Cities Data](https://github.com/kalyangupta12/indian-cities-data/tree/ce94ea75b7afdadac76de78dce4286ed11bdf82f) for the location picker. [MIT notice](frontend/data/india-cities.LICENSE.txt). |
| Bundled Noto Emoji vectors | Copyright © 2013 Google, Inc. [Noto Emoji source](https://github.com/googlefonts/noto-emoji) · [Apache 2.0 notice](frontend/public/reactions/noto/LICENSE.txt). |
| Animated Noto Emoji | Artwork by Google. Lead Radar displays the hosted animations. [Source](https://googlefonts.github.io/noto-emoji-animation/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |

### Community emote credits

The README and app display externally hosted community emotes. The links below identify their sources. Reuse terms for individual community emotes have not been verified.

- **BetterTTV** · [Opportunity and roadmap](https://betterttv.com/emotes/5d38aaa592fc550c2d5996b8), [audit](https://betterttv.com/emotes/5d7eefb7c0652668c9e4d394), [Sheets export](https://betterttv.com/emotes/59f06613ba7cdd47e9a4cad2), [outreach](https://betterttv.com/emotes/5b77ac3af7bddc567b1d5fb2), and [writing](https://betterttv.com/emotes/5ba6d5ba6ee0c23989d52b10).
- **Emoji.gg** · [PepeInspect](https://cdn3.emoji.gg/emojis/7350-pepeinspect.png) and [PepePerfect](https://emoji.gg/emoji/182109-pepeperfect).
- **Emotes.io** · [Pepe Chatting](https://emotes.io/discord-emoji/pepe_chatting.gif).
- **Discord Directory** · [PepeWave](https://discord.directory/emojis/pepewave-8782).

Frontend and backend dependencies carry their own license notices in their packages. The lockfiles record the versions used by [the frontend](frontend/package-lock.json) and [the backend](backend/package-lock.json).
