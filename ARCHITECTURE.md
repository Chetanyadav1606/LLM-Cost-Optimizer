# ARCHITECTURE

How TokenWise is built, how a description becomes a report, what the LLM costs, and what would change at 10,000 reports a day.

## System diagram

```mermaid
flowchart LR
  U[Browser] -->|plain English| I[POST /api/intake/parse]
  I --> RL{{Rate limit + length cap}}
  RL --> B{{Atomic $5/day budget reservation}}
  B --> G[(Groq gpt-oss-120b, strict JSON schema)]
  G --> V[Zod + catalog + range checks]
  V -->|proposed lines, inferred fields marked| U
  U -->|reviewed workload| A[POST /api/analyze]
  A --> E[Deterministic cost engine]
  P[(data/pricing/*.json, cited prices)] --> E
  T[(data/model-tiers.json, cited benchmarks)] --> E
  E -->|analysis| U
  U -->|workload| R[POST /api/reports]
  R --> E
  R --> DB[(Neon Postgres)]
  U -->|email after results| L[POST /api/leads]
  L --> DB
  L --> M[Resend email]
  X[Anyone with link] --> S["/r/slug page + OG image"]
  S -->|allowlist DTO| DB
  RL -.-> DB
  B -.-> DB
```

## Data flow: plain English to final report

1. **Describe.** The user types a description (max 2,000 characters). The browser sends it to `/api/intake/parse`.
2. **Guard.** The route checks the body size, the per-IP rate limit (salted hash; 5/minute, 40/day), the kill switch, and then reserves the worst-case cost of the call against today's $5 budget in one atomic `UPDATE`. If any check fails, the user gets a specific message and the manual form.
3. **Extract.** Groq returns JSON constrained by a strict schema. The server re-validates it with Zod, keeps only models that exist in the catalog, blanks out-of-range numbers and marks every estimated field as inferred. The reservation is settled down to the actual token cost.
4. **Review.** The proposed lines appear in the normal form with "AI estimate" badges and the model's notes. Nothing is calculated yet; the user edits and presses Calculate.
5. **Analyze.** `/api/analyze` validates the workload and runs the engine: baseline cost, then model choice, routing, caching and batch, each measured on what the previous step left, plus the separate Meterline scenario. No LLM is involved.
6. **Persist and share.** In the background the browser posts the workload to `/api/reports`; the server recomputes the analysis (so stored numbers can't be forged), stores it under a 16-character random slug and returns the public URL.
7. **Capture.** After seeing results the user can leave an email (company, role and spend optional). The lead is stored first, then the email is attempted, so an email failure never loses it.
8. **Public view.** `/r/[slug]` and `/api/reports/[slug]` render an allowlist DTO: models, volumes, costs and savings, with positional ids and no lead data. A per-report Open Graph image shows the savings figure.

## Stack

- **Next.js 16 (App Router) + React 19 + TypeScript (strict).** One deployable gives server-rendered pages (fast first paint for Lighthouse, real OG tags for share links), server-only route handlers (the LLM key never reaches the browser) and `next/og` for dynamic share images. Chosen over a Vite SPA because a SPA would need a separate backend for the LLM key and couldn't render per-report link previews without one.
- **Tailwind CSS v4** with hand-built components — no dashboard template.
- **Zod** — one set of schemas validates the form, every API boundary and the LLM's JSON output.
- **decimal.js** — money maths without floating-point drift; prices are stored as decimal strings.
- **Vitest** — unit, handler, component (happy-dom) and Postgres integration tests. **GitHub Actions** — lint, format, type-check, test, build.
- **Neon Postgres** via `@neondatabase/serverless` (HTTP, parameterised queries) for reports, leads, rate limits and the LLM budget. **Groq** for intake. **Resend** for email. **Vercel** for hosting.
- **Security:** strict CSP (no third-party scripts), HSTS, `X-Frame-Options: DENY`, `nosniff`; secrets only in server env vars; raw IPs never stored.

## Module boundaries

```
src/lib/domain/       schemas + types shared everywhere (no I/O)
src/lib/cost-engine/  pure, deterministic pipeline — never calls an LLM
src/lib/ai/           intake prompt, output schema and validation (pure)
src/server/           env, stores (Postgres + memory), rate limits, budget, intake, reports, leads, email
src/features/         client UI: workload builder, intake panel, results, report actions
src/app/              pages (/, /analyze, /methodology, /r/[slug]) and API route handlers
data/                 versioned pricing + model-tier JSON, each record cited
```

## Cost engine

`src/lib/cost-engine/` is a pure function: `analyzeWorkload(workload, catalog, tierLookup)`. It reads no clock, no network and no randomness, so the same input always gives the same report. It never calls an LLM.

**Lever order** (fixed, applied per workload line):

1. **Model choice.** Move to the cheapest model whose quality tier for this task meets the line's requirement (Frontier → Frontier only; Good enough → Frontier or Strong; Cheapest → any rated model). Unrated models are never recommended. The line only moves if the new model is strictly cheaper.
2. **Routing.** Send an assumed share of easy requests (30% for chat, classification, summarization and RAG; 20% for code and agentic) to the cheapest rated same-provider model that is cheaper still.
3. **Prompt caching.** Applied to the repeated-prefix share at a 90% hit rate, only when the provider publishes a cached price, the prefix meets the provider's minimum and volume is at least 8,640 requests/month (one every 5 minutes).
4. **Batch.** Applied to the batch-eligible share at the provider's batch price; combined with caching only where the provider documents that the discounts stack.

Each lever's saving is the change in cost from the previous step, measured on the traffic it actually touches. The savings therefore add up exactly to baseline − optimized, with no double counting (a test checks this across a sweep of inputs).

**Meterline committed capacity** (20% off optimized spend) is shown as a separate scenario, never folded into the optimized number.

**Inputs the engine trusts:** prices in `data/pricing/*.json` (each with a source URL and check date) and tiers in `data/model-tiers.json`, generated from cited benchmark numbers in `data/benchmarks.json` by `scripts/build-model-tiers.mjs` (see `MODEL_TIERS.md`). Every assumption above lives in `src/lib/cost-engine/assumptions.ts` with its rationale and is returned with each report.

**API:** `POST /api/analyze` validates the body with Zod (64 KB cap) and returns the analysis. Prices and tiers stay on the server; the browser receives only the computed report.

## LLM cost and latency bounds

- **Model:** Groq `openai/gpt-oss-120b`, $0.33 input / $0.71 output per 1M tokens (from our own catalog, see PRICING_SOURCES.md).
- **Worst case per call:** the system prompt is 3,743 bytes, and the description is at most 2,000 characters. Counting every byte as a token (a strict upper bound) plus framing gives about 6,000 input tokens. With the 3,000-token output cap, the worst case is **about $0.0041 per call**. That is the amount reserved before each call.
- **Typical case:** about $0.0008 per call (the production ledger after one real call on 2026-12-19). Settled spend, not reservations, is what counts against the cap.
- **Daily ceiling:** $5, enforced atomically in Postgres. That is at least ~1,200 calls/day even if every call hit the worst case, and roughly 6,000/day at typical cost. The cap can be lowered by config, but values above $5 are ignored in code. When it is reached, the endpoint returns `budget_exhausted` until midnight UTC and the manual form keeps working.
- **Latency:** 1.4–2.4 s observed end to end in live tests on 2026-12-19. The hard timeout is 20 s; a timeout returns `timeout` and the manual form.
- **Abuse bound:** 5 calls/minute and 40/day per IP hash. Inputs over 2,000 characters are rejected before any spend.

## Scaling to 10,000 reports a day

10,000 reports/day is about 0.12/second on average. Assuming a 10× peak, that is ~1.2/second. The current design handles most of that already:

- **Cost engine:** pure CPU, well under a millisecond per workload line. It scales with serverless instances; no change needed.
- **Database:** about 3–4 small writes per report (report row, rate-limit counters, an occasional lead). That is ~40,000 writes/day, which is light for Postgres. At that volume I would use Neon's pooled connection string, add a `created_at` index for analytics, and move rate-limit counters with short windows to Redis/Upstash, so the hottest table stops growing (today, old windows are deleted opportunistically).
- **AI intake is the real constraint.** If even 30% of reports used the AI reader at the typical cost, that would be ~3,000 calls × $0.0008 ≈ $2.40/day: under the cap. At the worst case it would hit $5 around 1,200 calls. Options, in order: cache identical descriptions by hash; trim the model list in the prompt to the providers the user names; move to `gpt-oss-20b` (about half the price) after checking extraction quality on a test set; raise the cap only as a deliberate business decision.
- **Public report pages and OG images** render on demand. Reports are immutable, so at scale I would cache them by slug (`"use cache"` with a long lifetime) and let the CDN serve repeat views; this matters if a report goes viral.
- **Email:** 10,000 reports at a 10–20% save rate is 1,000–2,000 emails/day. That fits Resend's paid tiers; it needs a verified sending domain.
- **Prices drift.** At this scale, a scheduled job should re-check provider pricing pages and flag diffs for review rather than auto-update, because every price must stay human-verified.
