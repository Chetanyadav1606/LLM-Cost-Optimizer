# TokenWise

TokenWise is a free, no-login web app that tells engineers and founders what their LLM API bill _should_ cost. Describe your workloads in plain English or with a short form, and get a model-by-model breakdown of savings from right-sizing models, routing, prompt caching and batch pricing, with every price traced to an official provider page. It is built as a lead-generation tool for Meterline (a fictional company for this assignment).

- **Live app:** <https://tokenwise-weld-eta.vercel.app>
- **Sample report:** <https://tokenwise-weld-eta.vercel.app/r/pKzMIJiixs70LjRS> (three labelled sample workloads)
- **Demo video (2 min 20 s, captioned, no audio):** <https://tokenwise-weld-eta.vercel.app/demo/tokenwise-demo.webm>. It is a screen recording of the live site, driven by a Playwright script, so it shows the real product end to end: plain-English intake, reviewing the AI's guesses, results, the share link, the public report and the methodology page. The file is also in the repo at [public/demo/tokenwise-demo.webm](public/demo/tokenwise-demo.webm).

## Screenshots

All captured from the live deployment on 2026-12-19.

| Plain-English intake                                   | AI estimates marked for review                                           |
| ------------------------------------------------------ | ------------------------------------------------------------------------ |
| ![AI intake](docs/screenshots/02-ai-intake-review.png) | ![AI notes and estimates](docs/screenshots/03-ai-estimates-marked.png)   |
| **Results, share link and save form**                  | **Public report (mobile)**                                               |
| ![Results](docs/screenshots/04-results.png)            | ![Public report on mobile](docs/screenshots/06-public-report-mobile.png) |

More: [landing page](docs/screenshots/01-landing.png) · [full public report](docs/screenshots/05-public-report.png) · [generated share image](docs/screenshots/07-og-image.png)

## Lighthouse (mobile, live URL)

| Page           | Performance | Accessibility | Best Practices | SEO |
| -------------- | ----------- | ------------- | -------------- | --- |
| `/`            | 97          | 100           | 100            | 100 |
| `/analyze`     | 98          | 100           | 100            | 100 |
| `/methodology` | 96          | 100           | 100            | 100 |
| `/r/[slug]`    | 97          | 100           | 100            | 90  |

Lighthouse 12.8.2, mobile emulation with default throttling, run on 2026-12-19 from a local machine against the production URL (headless Edge with background features disabled). Full reports: [`docs/lighthouse/`](docs/lighthouse/). Local runs vary: one `/analyze` run scored 71 on Performance (long scripting tasks during hydration); three repeats scored 98. Re-check with [PageSpeed Insights](https://pagespeed.web.dev/) before relying on these. The report page's SEO 90 is the deliberate `noindex` on shared reports.

## How it works

1. **Describe** each workload: provider and model, requests per month, input/output tokens, task type, quality requirement, share of repeated prompt prefix, share that can wait 24 hours. Or paste a plain-English description and let the AI reader fill in the form; every guessed field is marked for review, and nothing is calculated until you press Calculate.
2. **Calculate.** A deterministic engine (no LLM) applies four levers in a fixed order (model choice → routing → prompt caching → batch) using cited list prices and evidence-based quality tiers. Lever savings add up exactly to the total.
3. **Share or save.** Every report gets an unguessable public link with a generated preview image. Email is asked for only after results are shown. Savings above $1,000/month surface Meterline's committed-capacity option; below $50/month you get an honest "already efficient" message and a price-drop alert signup.

## Quick start

Requires Node.js 20.9+ (CI uses Node 24).

```bash
npm install
cp .env.example .env.local   # every value is optional for manual-only mode
npm run dev                  # http://localhost:3000
```

With no environment variables the app runs in manual-only mode, with an in-memory store for reports and leads (development only). Set `LLM_ENABLED=true` and `GROQ_API_KEY` to try the AI reader locally.

| Script                 | What it does                                                      |
| ---------------------- | ----------------------------------------------------------------- |
| `npm run dev`          | Start the dev server                                              |
| `npm run build`        | Production build                                                  |
| `npm run lint`         | ESLint                                                            |
| `npm run typecheck`    | Generate Next.js route types, then `tsc`                          |
| `npm test`             | Run all Vitest tests once (see [TESTS.md](TESTS.md))              |
| `npm run format`       | Prettier (with Tailwind class sorting)                            |
| `npm run db:migrate`   | Apply `db/schema.sql` to `DATABASE_URL` (idempotent)              |
| `npm run docs:pricing` | Regenerate `PRICING_SOURCES.md` from `data/pricing/*.json`        |
| `npm run docs:tiers`   | Regenerate tiers and `MODEL_TIERS.md` from `data/benchmarks.json` |

### Environment variables

See [`.env.example`](.env.example).

| Variable                                                           | Needed for                                                                                               |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                     | Neon Postgres: reports, leads, rate limits, LLM budget. Required in production for saving and AI intake. |
| `LLM_ENABLED`, `GROQ_API_KEY`, `LLM_MODEL`, `LLM_DAILY_BUDGET_USD` | Plain-English intake. The budget is capped at $5/day in code.                                            |
| `IP_HASH_SALT`                                                     | Salt for hashing client IPs (raw IPs are never stored)                                                   |
| `RESEND_API_KEY`, `EMAIL_FROM`                                     | Report email. Without them, leads are saved and email is skipped.                                        |
| `APP_BASE_URL`                                                     | Absolute links. Optional on Vercel (falls back to the production domain).                                |

### Deploy (Vercel)

1. Create a Vercel project from this repo (framework: Next.js; `vercel.json` sets it).
2. Add a Neon Postgres database from the Vercel Marketplace (sets `DATABASE_URL`), then run `npm run db:migrate` once with that URL in `.env.local`.
3. Add `LLM_ENABLED=true`, `GROQ_API_KEY`, `LLM_MODEL=openai/gpt-oss-120b`, `LLM_DAILY_BUDGET_USD=5` and a random `IP_HASH_SALT`. Optionally add `RESEND_API_KEY` and `EMAIL_FROM`.
4. Deploy. `/api/health` reports which features are on (without revealing any values).

## Decisions

1. **Next.js on Vercel instead of a Vite SPA plus separate API.** One deployable gives server-side LLM calls (the key never reaches the browser), server-rendered share pages with per-report Open Graph images, and route handlers for the API. The cost is a framework with fast-moving conventions (Next 16 Cache Components forced the draft store to be browser-only and the report page to stream inside `<Suspense>`).
2. **Lever order: model choice → routing → caching → batch**, not the SRS's downgrade → cache → batch → routing. Caching and batch savings depend on which model the traffic actually lands on, so routing has to be decided before them. Each lever is measured on what the previous one left, which makes double counting impossible by construction (and tested).
3. **Conservative over impressive.** No published cached price means no caching savings; undocumented batch+cache stacking means no stacking; DeepSeek is priced at its peak-hour rate; tier rules were tightened wherever a generous rule would recommend a weaker model. Reports may undersell savings; they should never oversell them.
4. **Groq `gpt-oss-120b` for intake, not a frontier model.** Extraction into a strict JSON schema is a narrow task. This model is in our own price catalog, so the $5/day cap is priced from the same cited data, and a call costs about $0.001 (live ledger: $0.0008 for one call). The trade-off is weaker judgement on ambiguous descriptions, which is why every guessed field is shown for review and the prompt carries explicit rules.
5. **The database is required in production for AI and saving, instead of falling back to memory.** A per-instance in-memory counter cannot enforce one global $5/day cap across serverless instances, and in-memory reports would vanish. Without `DATABASE_URL`, production runs manual-only rather than pretending. Budget reservation is a single conditional `UPDATE`, tested with 30 concurrent requests against the real database.

## Known limitations

- Email is not configured on the live deployment yet (no Resend key or verified domain), so "Email me this report" saves the lead and the share link works, but no email is sent. The UI says so.
- An unknown report slug renders the not-found page with HTTP 200, because the report page streams inside `<Suspense>`. Reports are `noindex`, so this doesn't affect search.
- Tiers come from public benchmarks run at each model's maximum reasoning effort; see [MODEL_TIERS.md](MODEL_TIERS.md) for the limits.

## Project documents

[ARCHITECTURE](ARCHITECTURE.md) · [BUILD_LOG](BUILD_LOG.md) · [TESTS](TESTS.md) · [PRICING_SOURCES](PRICING_SOURCES.md) · [MODEL_TIERS](MODEL_TIERS.md) · [PROMPTS](PROMPTS.md) · [GTM](GTM.md) · [UNIT_ECONOMICS](UNIT_ECONOMICS.md) · [CUSTOMER_CONVERSATIONS](CUSTOMER_CONVERSATIONS.md) · [LANDING_COPY](LANDING_COPY.md) · [METRICS](METRICS.md) · [RETRO](RETRO.md) · [PRD](PRD.md) · [SRS](SRS.md)
