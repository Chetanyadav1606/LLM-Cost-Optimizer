# BUILD_LOG

One entry per day of the 6-day window (brief received 2026-12-13, deadline 2026-12-19 11:59 PM IST). Honest record: I did not start building until the final day, so Days 1–5 are zero-hour entries and every commit in the git history is dated 2026-12-19.

## Day 1 -- 2026-12-14

**Hours worked:** 0 — no build work; read the brief and planned only, no code or commits.
**Shipped today:** Nothing.
**Learned:** —
**Stuck on:** —
**Tomorrow:** Start building.

## Day 2 -- 2026-12-15

**Hours worked:** 0 — no build work; read the brief and planned only, no code or commits.
**Shipped today:** Nothing.
**Learned:** —
**Stuck on:** —
**Tomorrow:** Start building.

## Day 3 -- 2026-12-16

**Hours worked:** 0 — no build work; read the brief and planned only, no code or commits.
**Shipped today:** Nothing.
**Learned:** —
**Stuck on:** —
**Tomorrow:** Start building.

## Day 4 -- 2026-12-17

**Hours worked:** 0 — no build work; read the brief and planned only, no code or commits.
**Shipped today:** Nothing.
**Learned:** —
**Stuck on:** —
**Tomorrow:** Start building.

## Day 5 -- 2026-12-18

**Hours worked:** 0 — no build work; read the brief and planned only, no code or commits.
**Shipped today:** Nothing.
**Learned:** —
**Stuck on:** —
**Tomorrow:** Start building.

## Day 6 -- 2026-12-19

**Hours worked:** 10
**Shipped today:** Read the brief, PRD and SRS; wrote the implementation plan and requirement checklist (`PROJECT_STATUS.md`). Scaffolded Next.js 16 + TypeScript + Tailwind v4; Zod schemas for workload lines and the pricing catalog; landing page shell with skip link and focus styles; GitHub Actions CI (lint, format, type-check, test, build). Then Phase 2: the multi-line workload builder (add / duplicate / remove, friendly number entry like "40k", inline explanations, accessible errors, draft saved in localStorage and synced across tabs). Pricing catalog for 19 models from 6 providers, every price from an official page checked today, with `PRICING_SOURCES.md` generated from the data. Then Phase 3: model quality tiers generated from cited public benchmarks (`MODEL_TIERS.md`), the deterministic cost engine (model choice → routing → caching → batch, plus the Meterline 20% scenario), `POST /api/analyze`, and a first results summary in the builder. Then Phases 4–7: plain-English intake on Groq `gpt-oss-120b` (strict JSON schema, validated output, inferred fields marked for review, per-IP rate limits and an atomic $5/day budget in Postgres); full results report with lever chart, top-3 options, Meterline and low-savings branches; shareable `/r/[slug]` reports with dynamic OG images; lead capture with honeypot and rate limit; methodology page; security headers. Pushed to GitHub (CI green) and deployed to Vercel with a Neon database: <https://tokenwise-weld-eta.vercel.app>. Lighthouse mobile on the live URL: Performance 96–98, Accessibility 100, Best Practices 100. 113 tests.
**Learned:** Next.js 16.5 enables Cache Components + Partial Prefetching by default, and Tailwind v4 ships a Turbopack loader instead of the PostCSS plugin. `LayoutProps` is a generated global type, so CI must run `next typegen` before `tsc`. Provider docs are often incomplete (Mistral shows "-" for some cached prices, Groq gives a 128–1024 range for the cache minimum, DeepSeek has no mid-tier model and peak/off-peak prices), so I wrote explicit rules that always pick the option that can't inflate savings. Benchmarks disagree a lot: GDPval ranks Claude Haiku 5.5 above GPT-6.2 Sol, so I kept it as Basic-tier evidence only, and tier rules are tightened wherever being generous would recommend a weaker model. Live testing the intake prompt found two real problems ("doesn't need to be the best" read as "cheapest"; injected text reported as a broken answer); both are fixed and written up in PROMPTS.md. Local Lighthouse runs are noisy: the same page scored 64 and 99 depending on Edge's background features.
**Stuck on:** Vitest 5 needs `@types/node` ≥22; the scaffold pins `^20`, so I bumped it to `^24`. The production build failed on `crypto.randomUUID()` because Cache Components forbids random values while prerendering; fixed by creating the draft store only in the browser, with a `null` server snapshot for `useSyncExternalStore`. In development, route handlers and pages got separate in-memory stores (Next bundles them separately), so share pages said "not found"; fixed with a `globalThis` store. `/analyze` had CLS 0.92 because the AI panel appeared only after hydration; fixed by server-rendering it. Zod 4's `new Function` probe tripped our CSP; fixed with `jitless` mode.
**Assumptions:** DeepSeek's peak-hour price is used as its list price. Routing assumes 30% of requests are easy (20% for code and agentic); caching assumes a 90% hit rate; both are stated on every report. The API key provided was a Groq key, so intake uses Groq instead of Anthropic. Email is not configured yet (no Resend key or domain): leads are saved and the UI says no email was sent.
**Tomorrow:** Deadline is tonight (11:59 PM IST). Recorded the demo video and wrote RETRO; submitting. Not done: the three customer conversations, so GTM.md and UNIT_ECONOMICS.md remain pre-interview drafts, and transactional email (needs a Resend key and verified domain).
