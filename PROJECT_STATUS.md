# PROJECT_STATUS.md — TokenWise (LLM Cost Optimizer for Meterline)

> Living document. Updated at the end of every phase. Last updated: **2026-12-19 (Phase 1 complete)**.

---

## 1. Current state

| Item            | Status                                                                                                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase           | **1 — Foundation & product shell: complete.** Next: Phase 2 (workload builder).                                                                                                                               |
| Repository      | Local git repo on `main`, Conventional Commits. **No GitHub remote yet** (needs your empty public repo).                                                                                                      |
| App             | Next.js 16.5.3 (Turbopack, Cache Components + Partial Prefetching on), React 19.3, TS strict, Tailwind 4.3, Zod 4.6, decimal.js. Routes: `/` (landing), `/analyze` (honest "under construction" placeholder). |
| Checks          | `lint`, `format:check`, `typecheck` (`next typegen && tsc`), `test`, `build`: all passing locally.                                                                                                            |
| CI              | `.github/workflows/ci.yml` written; runs once the repo is pushed to GitHub.                                                                                                                                   |
| Tests           | 11 passing (workload + catalog schemas). 0 cost-engine / LLM tests yet (Phases 3–4).                                                                                                                          |
| Deployed URL    | none yet (needs GitHub remote + `vercel login`)                                                                                                                                                               |
| Docs            | All 13 required root docs exist. Real content: README (quick start), BUILD_LOG Day 1, TESTS, LANDING_COPY draft, CUSTOMER_CONVERSATIONS interview guide. Others are honest stubs.                             |
| Local toolchain | Node v24.15.0, npm 11.12.1, git 2.54, Vercel CLI 68.6.0. Not installed: `gh` (optional).                                                                                                                      |

### Phase 1 notes

- `@types/node` bumped `^20` → `^24`: Vitest 5 requires ≥22, and CI runs Node 24.
- `vitest.config.mts` (not `.ts`) because the package isn't `"type": "module"`, and Vite warns about ESM in a CJS-loaded config.
- `/analyze` exists so header and hero CTAs aren't dead links. It says plainly that the builder isn't available yet.
- Mocked social proof lives only in LANDING_COPY.md (labeled); it is **not** rendered on the site.

### Source documents read

- `Web Dev Assignment 2026 Credex.pdf` (8 pages, all read) — **the source of truth**. Where PRD/SRS/master prompt differ from it, the PDF wins.
- `PRD.md`, `SRS.md`, `CLAUDE_CODE_MASTER_PROMPT.md` — consistent with the PDF. They add stricter internal targets (decimal-safe money, calculation trace, `/api/health`, AI kill switch) that we adopt.

---

## 2. Timeline assumption (please confirm)

The brief says _deadline = release date + 6 days, 11:59 PM IST_. The documents were placed in this folder on 2026-12-19, so I am assuming:

| Day    | Date                                | Planned phases                                                                      |
| ------ | ----------------------------------- | ----------------------------------------------------------------------------------- |
| Day 1  | Sat 2026-12-19                      | Phase 0 (done) + Phase 1 foundation, `git init`, first commits, first Vercel deploy |
| Day 2  | Sun 2026-12-20                      | Phase 2 workload builder + start pricing/benchmark research (Phase 3a)              |
| Day 3  | Mon 2026-12-21                      | Phase 3 pricing catalog, model tiers, cost engine, ≥5 engine tests                  |
| Day 4  | Tue 2026-12-22                      | Phase 4 AI intake (LLM, schema validation, fallback, spend cap, rate limit)         |
| Day 5  | Wed 2026-12-23                      | Phase 5 results + share URL + OG image; Phase 6 leads + email                       |
| Day 6  | Thu 2026-12-24                      | Phase 7 QA, Lighthouse, screenshots, docs, retro                                    |
| Buffer | Fri 2026-12-25 (deadline 23:59 IST) | Final fixes, demo video, form submission                                            |

**Hard rule from the brief:** commits on **≥5 distinct calendar days** and **6 dated BUILD_LOG entries**. This cannot be satisfied by building everything in one sitting. Work must genuinely happen across the days. I will never backdate commits or invent log entries.

If the real release date was earlier than 2026-12-19, tell me. The plan has to compress, and BUILD_LOG must honestly record any days already passed (`Hours worked: 0`).

---

## 3. What the product is (summary)

A free, no-login web app (working name **TokenWise**, taken from the PRD; the brief says naming is part of the test) where an engineer or founder:

1. describes their LLM workload as several lines, either manually or in plain English that an LLM turns into structured fields they review,
2. gets an **instant, deterministic** cost breakdown: current spend, cheaper models that meet their quality bar for that task, caching, batch, and routing savings, plus a separate Meterline 20% committed-capacity scenario,
3. sees honest results (a big Meterline CTA if savings exceed $1k/mo; "you're already efficient" plus a price-drop alert if under $50/mo),
4. optionally saves the report with an email (asked only after results), which gets stored and emailed,
5. shares a public, PII-free report URL with a dynamic OG image showing the savings figure (the growth loop).

The grading leans heavily on **non-code** work (25% entrepreneurial docs, 15% "thinking"), so the docs are first-class deliverables, not afterthoughts.

---

## 4. Recommended architecture

### 4.1 Stack

| Concern                        | Choice                                                                                                                                                                                                                                 | Why                                                                                                                                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework                      | **Next.js (App Router) + React + TypeScript (strict)**                                                                                                                                                                                 | One deployable covers SSR pages (good Lighthouse and OG meta), API route handlers (server-only LLM key), and `next/og` for dynamic OG images. Brief prefers TS.                                       |
| Styling                        | **Tailwind CSS v4** + hand-built components (Radix/headless primitives only where accessibility needs them, e.g. Select, Dialog)                                                                                                       | Allowed by the brief; no dashboard templates. Small CSS output.                                                                                                                                       |
| Validation                     | **Zod**                                                                                                                                                                                                                                | One schema set shared by the form, API boundaries, and LLM output validation. Can emit JSON Schema for structured outputs.                                                                            |
| Money math                     | **decimal.js** (store prices as strings; round only for display)                                                                                                                                                                       | Meets SRS 7.4 (no float drift). Token × price products can exceed 2^53 in integer micro-units.                                                                                                        |
| Chart                          | **Hand-rolled SVG** lever-contribution bar, with an accessible data table                                                                                                                                                              | Recharts adds roughly 100 KB+ of client JS and risks the Lighthouse ≥85 performance target. One chart doesn't justify a library. _(Deviation from SRS suggestion; will be documented as a Decision.)_ |
| Database                       | **Neon Postgres** (via Vercel Marketplace integration) + **Drizzle ORM**                                                                                                                                                               | Real Postgres as the brief requires; serverless driver suits Vercel; Drizzle is typed and light. Supabase is the equally valid alternative.                                                           |
| Rate limit + LLM budget ledger | **Postgres tables** (hashed-IP fixed windows; daily spend ledger with atomic conditional `UPDATE … WHERE spent + reserve <= cap RETURNING`)                                                                                            | Concurrency-safe $5/day cap without a second service (no Upstash/Redis account). Trade-off: one extra DB round trip per guarded request, which is fine at this scale.                                 |
| LLM (intake only)              | **Anthropic Claude via `@anthropic-ai/sdk`**, structured outputs (`output_config.format` / `messages.parse` with Zod), behind a small provider-agnostic `IntakeExtractor` interface, plus a **mock adapter** for tests and offline use | Schema-constrained JSON reduces invalid output; we still re-validate in code. Model is set by `LLM_MODEL` env var. **Model choice is an open decision (see §8).**                                     |
| Email                          | **Resend**                                                                                                                                                                                                                             | Simple API and free tier. ⚠ Sending to arbitrary recipients needs a **verified domain** (see §5).                                                                                                     |
| OG image                       | **`next/og` `ImageResponse`** at `/r/[slug]/opengraph-image`                                                                                                                                                                           | Dynamic per report; built into Next.                                                                                                                                                                  |
| Tests                          | **Vitest** (unit + route-handler integration). Playwright smoke test only if time allows                                                                                                                                               | Fast, TS-native.                                                                                                                                                                                      |
| CI                             | **GitHub Actions**: `npm ci` → lint → `tsc --noEmit` → `vitest run` (→ `next build`) on push to `main` and on PRs                                                                                                                      | Brief requirement.                                                                                                                                                                                    |
| Hosting                        | **Vercel** (Hobby)                                                                                                                                                                                                                     | Native Next.js; CLI already installed.                                                                                                                                                                |

### 4.2 System diagram (draft, final version goes in ARCHITECTURE.md)

```mermaid
flowchart LR
  U[Visitor browser] -->|manual form, localStorage draft| UI[Next.js pages / React client]
  UI -->|POST /api/intake/parse| INTAKE[Intake route]
  INTAKE --> RL[Rate limiter + input cap]
  RL --> BUD[Daily $5 budget ledger - atomic reserve]
  BUD --> LLM[(Claude API - structured output)]
  LLM --> VAL[Zod validation + normalise + inferred flags]
  VAL -->|proposed lines OR typed fallback error| UI
  UI -->|POST /api/analyze| ENG[Pure cost engine - no LLM]
  CAT[(Pricing catalog + model tiers - versioned JSON in repo)] --> ENG
  ENG --> UI
  UI -->|POST /api/reports| DB[(Neon Postgres)]
  UI -->|POST /api/leads| LEAD[Lead route] --> DB
  LEAD --> MAIL[Resend email with report link]
  V2[Public viewer / social crawler] -->|GET /r/:slug + OG image| PUB[Public report page - allowlisted DTO] --> DB
```

### 4.3 Proposed directory layout

```
src/app/                 routes: / (landing), /analyze, /r/[slug], /methodology, api/*
src/components/          UI primitives (Button, Field, NumberInput, Badge…)
src/features/workloads/  builder, line editor, draft persistence hook
src/features/intake/     plain-English box, review/diff UI with "inferred" markers
src/features/results/    headline, per-line table, top-3 comparison, lever chart, CTAs
src/lib/domain/          shared types + Zod schemas (WorkloadLine, Report…)
src/lib/catalog/         loads + validates data/pricing & data/model-tiers
src/lib/cost-engine/     pure deterministic pipeline + trace (no I/O)
src/lib/ai/              IntakeExtractor interface, anthropic adapter, mock adapter, prompt
src/lib/security/        rate limit, budget ledger, ip hashing, input caps
src/server/              db (drizzle schema/client), email, report repository, DTO projection
data/pricing/*.json      one file per provider; every price has sourceUrl + checkedAt
data/model-tiers/*.json  tier per (model, taskType) with evidence URL + judgment note
tests/                   vitest suites
```

### 4.4 Cost-engine lever order (proposal, finalized and tested in Phase 3)

Levers are applied **sequentially to the remaining spend**, and each lever's contribution is its marginal delta, so **Σ lever savings = baseline − optimized exactly**.

1. **Baseline**: current model at list price.
2. **Model choice (downgrade)**: cheapest model whose task-specific tier meets the quality requirement. Comes first because it changes which price sheet every later lever uses. This is what prevents "caching savings on a model you've replaced".
3. **Routing**: only when (2) couldn't move the whole line (e.g. "must stay frontier"). Partition requests: an assumed easy share goes to the provider's small model, the rest stays on the chosen model. Requests are split, never duplicated. The default split is per task type with a written rationale (finalized in Phase 3). Routing contributes 0 if (2) already chose a model at least as cheap.
4. **Prompt caching**: on the repeated-prefix share of input tokens, for each resulting partition's model, using that provider's real cache write/read rates and minimum-prefix rules. Skipped (with a warning) where unsupported.
5. **Batch**: on the batch-eligible share of requests, using that provider's batch discount. Stacked with caching **only where provider docs say they stack**; otherwise the better of the two applies and the trace says why.
6. **Meterline committed capacity** (separate scenario, never merged into "optimized"): flat 20% off the optimized list-price spend, labeled as an assumption from the brief.

Model choice comes before pricing modes because the pricing modes depend on which model you're on. The SRS lists the order as downgrade → cache → batch → routing; moving routing before cache/batch is a deliberate change, and the rationale will be documented in ARCHITECTURE.md.

---

## 5. External services, accounts, and API keys

| Service             | Needed for                                        | Account?             | Env vars                                                                  | Notes / blockers                                                                                                                                                                                                                                 |
| ------------------- | ------------------------------------------------- | -------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **GitHub**          | Public repo, Actions CI                           | Yes (you have one?)  | none                                                                      | Create an **empty public repo** on github.com; I push to it. `gh` CLI not required.                                                                                                                                                              |
| **Vercel**          | Hosting, preview deploys                          | Yes (free Hobby)     | set in dashboard                                                          | CLI is installed; you run `vercel login` once (interactive).                                                                                                                                                                                     |
| **Neon** (Postgres) | Reports, leads, rate-limit windows, budget ledger | Yes (free)           | `DATABASE_URL`                                                            | Easiest via Vercel → Storage → Neon, which injects `DATABASE_URL` automatically.                                                                                                                                                                 |
| **Anthropic API**   | Plain-English intake (only LLM use)               | Yes (Claude Console) | `ANTHROPIC_API_KEY`, `LLM_MODEL`, `LLM_ENABLED`, `LLM_DAILY_BUDGET_USD=5` | Also set a **spend limit in the Console** as defense in depth beyond the code-level cap. The app works fully with `LLM_ENABLED=false`.                                                                                                           |
| **Resend**          | Transactional "your report" email                 | Yes (free)           | `RESEND_API_KEY`, `EMAIL_FROM`                                            | ⚠ **Without a verified domain, Resend only delivers to your own account email.** To email real users you need a domain you control (DNS records). If you have none, we ship with that limitation documented honestly, or you buy a cheap domain. |
| App config          | Links in emails/OG                                | none                 | `APP_BASE_URL`, `IP_HASH_SALT`                                            | `IP_HASH_SALT` so raw IPs are never stored.                                                                                                                                                                                                      |

No other paid services. `CRON_SECRET` is only needed if we reach the price-alert bonus.

**None of these are needed for Phase 1.** Phase 1 runs entirely locally. Keys are needed by: Vercel (end of Day 1, optional), Neon (Phase 5/6), Anthropic (Phase 4), Resend (Phase 6).

---

## 6. Dependencies to install (Phase 1 unless noted)

**Runtime:** `next`, `react`, `react-dom`, `zod`, `decimal.js`, `clsx`
**Later phases:** `@anthropic-ai/sdk` (P4), `drizzle-orm` + `@neondatabase/serverless` (P5), `resend` (P6), `nanoid` (P5, unguessable slugs), selected `@radix-ui/*` primitives only as needed
**Dev:** `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `tailwindcss` + `@tailwindcss/postcss`, `eslint` + `eslint-config-next`, `prettier`, `vitest`, `@vitejs/plugin-react` (if component tests), `drizzle-kit` (P5)

Versions are pinned to latest stable at install time via `create-next-app`, not guessed.

---

## 7. Implementation roadmap

Every phase ends with lint + type-check + tests green, a PROJECT_STATUS update, and a BUILD_LOG note for the day.

### Phase 1 — Foundation & product shell (Day 1)

- `git init`, `.gitignore` (incl. `.env*` except `.env.example`, and the assignment PDF, see §8), `.env.example`.
- Scaffold Next.js + TS strict + Tailwind + ESLint + Prettier + Vitest.
- Design tokens (color, type scale, spacing, focus ring), base components, responsive header/footer, skip link.
- Landing page shell (hero, how-it-works, FAQ placeholders driven by LANDING_COPY.md later). No fake stats.
- Domain types + Zod schemas: `WorkloadLine`, `TaskType`, `QualityRequirement`, `FieldOrigin`, catalog record schemas.
- `npm` scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `format`.
- `.github/workflows/ci.yml` (lint, typecheck, test on push to main + PRs).
- Root doc stubs with honest "TODO" markers: README, ARCHITECTURE, BUILD_LOG (Day 1 entry real, others empty headings), TESTS, etc.
- A first trivial schema test so CI is green from commit one.
- Optional end of Day 1: first Vercel deploy of the shell (needs your `vercel login` and a GitHub remote).
- Commits, e.g.: `chore: scaffold next.js app with typescript and tailwind`, `feat: add workload domain schemas`, `ci: run lint, typecheck and tests on push`.

### Phase 2 — Workload builder (Day 2)

Multi-line form (add / edit / duplicate / remove), provider→model selectors from catalog, inline explanations (tokens, prefix %, batch %), validation messages, localStorage draft persistence with schema-checked rehydration, accessible keyboard flow. Tests: reducer add/dup/remove, persistence round-trip, corrupt-draft recovery.

### Phase 3 — Pricing catalog, model tiers, cost engine (Day 2–3)

- Research official pricing pages for 6 providers × (flagship, mid, small): OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, open-weight hosted (Groq and/or Together). Record input/output/cache-write/cache-read/batch rates, URL, checked date. Unverifiable means the model is marked unavailable, never guessed.
- Tier each model per task type with benchmark/leaderboard/provider-doc links (e.g. LMArena, SWE-bench, provider eval tables).
- Pure engine + trace + warnings, per §4.4.
- Tests (≥5): baseline, multi-line aggregation, quality-constrained selection, provider-specific cache math, batch on eligible share only, **no double counting (Σ levers = baseline − optimized; no cache savings attributed to a replaced model)**, Meterline 20% scenario, missing price leads to unavailable, zero/boundary values.
- Write PRICING_SOURCES.md and MODEL_TIERS.md from the same data files.

### Phase 4 — AI intake (Day 4)

`POST /api/intake/parse`: input length cap → per-IP rate limit → kill switch → atomic budget reservation (worst-case cost from max input × max_tokens) → LLM call with timeout + bounded `max_tokens` → Zod validation → reconcile actual spend. Typed error union (`disabled | rate_limited | budget_exhausted | timeout | invalid_output | provider_error`) leads to a clear UI fallback to the manual form. Review UI marks inferred fields. PROMPTS.md. Tests: malformed JSON rejected, schema-invalid rejected, partial output normalized with inferred flags, timeout, disabled, budget exhausted, **concurrent budget reservations can't exceed cap**.

### Phase 5 — Results & sharing (Day 5)

Headline numbers, per-line breakdown with one-sentence reasons, top-3 comparison, SVG lever chart + table, assumptions/sources panel, $1k / $50 branches, methodology page. `POST /api/reports` (Neon, nanoid slug), `/r/[slug]` public page from an **allowlisted DTO**, dynamic OG image + Twitter card meta. Tests: DTO redaction (no email/company), report retrieval.

### Phase 6 — Lead capture & email (Day 5)

Post-results save form (email required; company/role/spend band optional), honeypot + rate limit, Resend email with report link; email failure never loses the saved report. "Tell me when prices drop for my stack" signup on the low-savings path. Tests: lead validation, rate limit, email-failure isolation.

### Phase 7 — QA, deploy, docs (Day 6 + buffer)

Production build, a11y pass (labels, focus, contrast, keyboard), Lighthouse mobile on the deployed URL (Perf ≥85, A11y ≥90, BP ≥90), security headers, 3+ real screenshots, finalize every doc, verify `git log` day count, final checklist of complete / incomplete / blocked.

### Bonus (only after MVP is fully done)

Candidates in order of value-per-hour: launch post/X thread → usage CSV import → embeddable widget → live spot-check → price-change alerts.

---

## 8. Open decisions for your review

> **Defaults applied for Phase 1 (you said "yes" without choosing; easy to change):** name = TokenWise; PDF git-ignored; PRD/SRS/master prompt committed; Day 1 = 2026-12-19; `LLM_MODEL=claude-opus-5-5` in `.env.example` (not used until Phase 4). Still open: #1 final model choice, #4 email domain.

1. **Intake LLM model.** The code default, per Anthropic's current guidance, is **Claude Opus 5.5** (`claude-opus-5-5`, $4 / $20 per 1M tokens). Thinking can't be disabled on it, so we'd run it at `effort: "low"`. At roughly 2k input + 1k output tokens per extraction that's about **$0.03 per call, so about 170 calls/day** before the $5 cap trips. **Claude Haiku 5.5** (`claude-haiku-5-5`, $0.10 / $0.50) would cost about $0.0007 per call (about 7,000 calls/day) and is likely enough for this simple extraction, but switching to it is your call. Either way it's one env var (`LLM_MODEL`), and the choice and its cost math go in ARCHITECTURE.md. _(Prices from Anthropic's model reference, cached 2026-11-03; re-verified against the official pricing page in Phase 3.)_
2. **Product name.** Keep "TokenWise" (from the PRD) or choose another? Naming is graded. Can be decided by Phase 5 (it affects OG images and copy).
3. **Committing the assignment PDF.** I recommend **not** committing it (it's the company's brief; the repo will be public) and adding it to `.gitignore`. PRD.md and SRS.md will be committed as the master prompt asks. I'd also commit CLAUDE_CODE_MASTER_PROMPT.md as transparent disclosure of AI-tool use, which supports the RETRO "how you used AI tools" answer. Your call.
4. **Email domain.** Do you have a domain for Resend? If not, see §5.
5. **Timeline.** Confirm the release date (§2).

---

## 9. Things only you can do (cannot be automated or faked)

| Task                                                                               | Why it's yours                                                                                                    | When                                                                   |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **3 real customer conversations** (10–15 min each with people paying for LLM APIs) | The brief says invented interviews mean instant rejection. I'll prepare an interview guide + template in Phase 1. | Start scheduling **today**; results should shape the product by Day 4. |
| Create GitHub repo, Vercel, Neon, Anthropic, Resend accounts                       | Credentials / interactive login                                                                                   | Before the phase that needs each (§5)                                  |
| BUILD_LOG hours and reflections                                                    | Must match your actual work                                                                                       | Daily                                                                  |
| RETRO.md answers & self-ratings                                                    | Your experience                                                                                                   | Day 6 (I can help structure, not invent)                               |
| Demo video                                                                         | Recording                                                                                                         | Day 6/buffer                                                           |
| Run Lighthouse on deployed URL / approve screenshots                               | Verification                                                                                                      | Phase 7                                                                |
| Submit the Google Form                                                             | Submission                                                                                                        | Before 2026-12-25 23:59 IST (assumed)                                  |

---

## 10. Risks

| Risk                                                              | Mitigation                                                                             |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Not enough distinct commit days                                   | Commit at the end of every working session; never backdate.                            |
| Pricing research takes longer than planned (18+ models × 5 rates) | Start Day 2; mark unverifiable models unavailable instead of blocking.                 |
| Customer conversations slip                                       | Schedule on Day 1; they're 25% of the grade (with other entrepreneurial docs).         |
| Lighthouse perf on results page                                   | SVG chart, server components by default, minimal client JS, `next/font`.               |
| Resend domain restriction                                         | Decide in §8.4; document honestly.                                                     |
| LLM abuse / cost                                                  | Input cap, IP rate limit, atomic $5 ledger, timeout, kill switch, Console spend limit. |
| PII leak via public report                                        | Separate private record vs public DTO; redaction test.                                 |

---

## 11. Requirement traceability checklist

Legend: **P0–P7** = phase. ☐ = not done. Every row maps to the assignment PDF (page in brackets).

### 11.1 Product flow [p.2]

- ☐ No login required anywhere — P1–P7
- ☐ Email asked only after results are shown — P6
- ☐ Cold visitor lands → describes workload → instant breakdown → save via email → shareable URL — P1–P6
- ☐ High-savings users offered a Meterline call — P5/P6

### 11.2 MVP 1 — Workload input [p.2–3]

- ☐ ≥6 providers: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, ≥1 hosted open-weight (Groq/Together) — P3 (catalog), P2 (UI)
- ☐ Flagship, mid-tier, smallest model per provider (current as of submission week) — P3
- ☐ Multiple workload lines — P2
- ☐ Per line: provider + model — P2
- ☐ Requests per month — P2
- ☐ Avg input tokens & output tokens per request — P2
- ☐ Task type (chat, classification/extraction, summarisation, code gen, RAG/Q&A, agentic) — P1 (schema), P2
- ☐ Quality requirement (frontier / good enough / cheapest that works) — P1, P2
- ☐ Repeated-prefix share (caching) — P2
- ☐ Share of requests that can wait 24h (batch) — P2
- ☐ Form state persists across reloads — P2

### 11.3 MVP 2 — Plain-English intake [p.3]

- ☐ Free-text box for workload description — P4
- ☐ LLM converts to structured workload lines using structured/JSON output — P4
- ☐ Output validated against a schema in code — P4
- ☐ Extracted fields shown for review & editing **before** any cost calc — P4
- ☐ Inferred values visibly marked — P4
- ☐ Failure / timeout / invalid data → manual form with clear message — P4
- ☐ Tool works with AI turned off — P2 (manual path), P4 (kill switch)
- ☐ Full prompt(s) in PROMPTS.md — P4
- ☐ LLM used **only** here; costs & recommendations are deterministic code — P3/P4

### 11.4 MVP 3 — Cost engine [p.3]

- ☐ Current monthly cost from published per-token prices — P3
- ☐ Model downgrade: cheapest models whose tier meets requirement for that task type — P3
- ☐ Prompt caching using each provider's real cache pricing — P3
- ☐ Batch pricing on share that can wait — P3
- ☐ Routing with stated assumed split and rationale — P3
- ☐ Meterline committed capacity, flat 20% off list, stated — P3
- ☐ No double counting; no caching savings on a replaced model — P3 (+ test)
- ☐ Order of levers shown in-product and explained — P3/P5
- ☐ MODEL_TIERS.md: tiers per task type, each placement backed by benchmark/leaderboard/provider doc — P3
- ☐ PRICING_SOURCES.md: every price → official URL + checked date, in the required format — P3

### 11.5 MVP 4 — Results page [p.3–4]

- ☐ Big headline: current monthly, optimised monthly, annual savings — P5
- ☐ Per-line: current model & cost → recommended change → savings + one-sentence reason — P5
- ☐ Top-3 model options per line (price, quality tier, trade-off) — P5
- ☐ Chart of lever contributions (downgrade, caching, batch, routing) — P5
- ☐ Savings > $1,000/mo → Meterline surfaced prominently — P5
- ☐ Savings < $50/mo or efficient → honest message + "tell me when prices drop" signup — P5/P6
- ☐ Screenshot-worthy visual quality — P5/P7

### 11.6 MVP 5 — Lead capture, storage, abuse protection [p.4]

- ☐ Email capture + optional company, role, monthly LLM spend band — P6
- ☐ Stored in real backend (Neon Postgres) — P5/P6
- ☐ Transactional email (Resend) with report link — P6
- ☐ Per-IP rate limiting on lead form **and** LLM endpoint — P4/P6
- ☐ Max input length on both — P4/P6
- ☐ Hard daily spend cap on LLM key; documented behaviour when hit — P4

### 11.7 MVP 6 — Shareable result URL [p.4]

- ☐ Unique public URL per report — P5
- ☐ Email & company stripped from public version; models, volumes, savings shown — P5 (+ test)
- ☐ Dynamically generated OG image showing savings + Twitter/X card tags — P5
- ☐ Designed as a growth loop (share CTA, "run your own" CTA on public page) — P5

### 11.8 Constraints [p.4]

- ☐ Next.js justified in ARCHITECTURE.md — P1/P7
- ☐ TypeScript — P1
- ☐ No website builders / dashboard templates — all
- ☐ Lighthouse mobile on deployed URL: Perf ≥85, A11y ≥90, BP ≥90 — P7
- ☐ No secrets in repo or client bundle; LLM calls server-side — P1/P4
- ☐ Visitor cannot run up >$5/day on LLM key — P4

### 11.9 Deliverables [p.5]

- ☐ Public GitHub repo URL — P1 (you create)
- ☐ Live deployed URL (Vercel) reachable — P1 (shell), P7 (final)
- ☐ Google Form submitted — you, buffer day

### 11.10 Engineering files at repo root [p.5–6]

- ☐ README.md: 2–3 sentence summary; 3+ screenshots; demo video link; quick start (install, run, deploy, env vars); **Decisions** (5 trade-offs); deployed URL — P1 stub → P7
- ☐ ARCHITECTURE.md: Mermaid/ASCII diagram; data flow plain-English → report; stack rationale; LLM cost & latency bounds; 10,000 reports/day plan — P1 stub → P7
- ☐ BUILD_LOG.md: 6 daily entries in exact format (`## Day N — YYYY-MM-DD`, Hours worked, Shipped today, Learned, Stuck on, Tomorrow) — daily
- ☐ RETRO.md: 5 questions, 150–400 words each (hardest bug; reversed decision; prompt evolution with breaking input; AI tool usage incl. a caught mistake; 1–10 self-ratings ×5 with reasoning) — P7 (yours)
- ☐ TESTS.md: every test (file, coverage, how to run); ≥8 total, ≥5 cost engine incl. no-double-count, ≥2 LLM output validation — P3/P4 → P7
- ☐ `.github/workflows/ci.yml`: lint, type-check, tests on push to main; latest commit green — P1
- ☐ PRICING_SOURCES.md (required format) — P3
- ☐ MODEL_TIERS.md (tiers, sources, judgment notes) — P3
- ☐ PROMPTS.md (prompts, schema, rationale, what didn't work) — P4

### 11.11 Entrepreneurial files [p.6–7]

- ☐ GTM.md (300–700 words): exact title + company stage; trigger moment + search query; specific communities/newsletters/Discords/X lists; first 100 users in 30 days, $0; Meterline-only channel; week-1 numbers — Day 3–5 (drafted with you; informed by interviews)
- ☐ UNIT_ECONOMICS.md (300–700 words): customer value (margin & contract assumptions); CAC per GTM channel; report→call→paying conversion needed; what must be true for $1M ARR in 18 mo; math shown — Day 4–5
- ☐ CUSTOMER_CONVERSATIONS.md: 3 **real** conversations, 150–300 words each; name/initials, role, stage, monthly spend, 3+ quotes, most surprising thing, product change — **you**, guide/template in P1
- ☐ LANDING_COPY.md: hero ≤10 words, sub ≤25 words, CTA, social proof (labeled mocked), FAQ ×5 incl. "Is my data stored?" & "How accurate is this?" — P1 draft → P5
- ☐ METRICS.md (200–500 words): North Star + why; 3 input metrics; first instrumentation; change-direction threshold; not DAU — Day 5

### 11.12 Git history [p.7]

- ☐ Commits on ≥5 distinct calendar days in the window — daily
- ☐ Conventional Commits — all
- ☐ Meaningful messages (no "update"/"wip") — all

### 11.13 Ground rules [p.8]

- ☐ AI tool use disclosed in RETRO.md — P7
- ☐ Every number cites a source (prices & benchmarks spot-checked) — P3
- ☐ No private/closed-source deps, no hardcoded secrets — all
- ☐ Ambiguities resolved by stated assumptions recorded in BUILD_LOG.md — daily

---

## 12. Next actions

1. **You:** create an **empty public GitHub repo** and share the URL so I can add the remote and push (this turns on CI).
2. **You (optional, today):** `vercel login` so the shell can be deployed on Day 1.
3. **You:** fill in Day 1 "Hours worked" in BUILD_LOG.md; book the 3 customer conversations.
4. **Me, Day 2:** Phase 2 workload builder, then start Phase 3 pricing research.
