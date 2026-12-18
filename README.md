# TokenWise

> **Status: in development (Day 1 of 6).** Sections marked _TODO_ are filled in as the work happens.

TokenWise is a free, no-login web app that tells engineers and founders what their LLM API bill _should_ cost. Describe your workload in plain English or numbers and get a sourced, model-by-model breakdown of savings from right-sizing models, routing, prompt caching and batch pricing. It is built as a lead-generation tool for Meterline (a fictional company for this assignment).

- **Live app:** _TODO: deployed URL_
- **Demo video:** _TODO: link_

## Screenshots

_TODO: at least 3 real screenshots of the deployed app._

## Quick start

Requires Node.js 20.9+ (CI uses Node 24).

```bash
npm install
cp .env.example .env.local   # every value is optional for manual-only mode
npm run dev                  # http://localhost:3000
```

| Script              | What it does                               |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | Start the dev server                       |
| `npm run build`     | Production build                           |
| `npm run lint`      | ESLint                                     |
| `npm run typecheck` | Generate Next.js route types, then `tsc`   |
| `npm test`          | Run all Vitest tests once (see `TESTS.md`) |
| `npm run format`    | Prettier (with Tailwind class sorting)     |

### Environment variables

See [`.env.example`](.env.example). The app runs without any of them; the AI intake, saved reports and email switch on as each is configured.

| Variable                                                                | Needed for                             |
| ----------------------------------------------------------------------- | -------------------------------------- |
| `APP_BASE_URL`                                                          | Absolute links in emails and OG tags   |
| `IP_HASH_SALT`                                                          | Hashing IPs for rate limiting          |
| `DATABASE_URL`                                                          | Neon Postgres (reports, leads, limits) |
| `LLM_ENABLED`, `ANTHROPIC_API_KEY`, `LLM_MODEL`, `LLM_DAILY_BUDGET_USD` | Plain-English intake                   |
| `RESEND_API_KEY`, `EMAIL_FROM`                                          | Report email                           |

### Deploy

_TODO: Vercel deployment steps._

## Decisions

_TODO: five real trade-offs, written as they are made._

## Project documents

[ARCHITECTURE](ARCHITECTURE.md) · [BUILD_LOG](BUILD_LOG.md) · [TESTS](TESTS.md) · [PRICING_SOURCES](PRICING_SOURCES.md) · [MODEL_TIERS](MODEL_TIERS.md) · [PROMPTS](PROMPTS.md) · [GTM](GTM.md) · [UNIT_ECONOMICS](UNIT_ECONOMICS.md) · [CUSTOMER_CONVERSATIONS](CUSTOMER_CONVERSATIONS.md) · [LANDING_COPY](LANDING_COPY.md) · [METRICS](METRICS.md) · [RETRO](RETRO.md) · [PRD](PRD.md) · [SRS](SRS.md)
