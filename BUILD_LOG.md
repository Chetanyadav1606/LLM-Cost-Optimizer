# BUILD_LOG

One entry per day of the 6-day window. Written on the day; never backfilled with invented work.

## Day 1 — 2026-12-19

**Hours worked:** _TODO (fill in honestly)_
**Shipped today:** Read the brief, PRD and SRS; wrote the implementation plan and requirement checklist (`PROJECT_STATUS.md`). Scaffolded Next.js 16 + TypeScript + Tailwind v4; Zod schemas for workload lines and the pricing catalog; landing page shell with skip link and focus styles; GitHub Actions CI (lint, format, type-check, test, build). Then Phase 2: the multi-line workload builder (add / duplicate / remove, friendly number entry like "40k", inline explanations, accessible errors, draft saved in localStorage and synced across tabs). Pricing catalog for 19 models from 6 providers, every price from an official page checked today, with `PRICING_SOURCES.md` generated from the data. 49 tests.
**Learned:** Next.js 16.5 enables Cache Components + Partial Prefetching by default, and Tailwind v4 ships a Turbopack loader instead of the PostCSS plugin. `LayoutProps` is a generated global type, so CI must run `next typegen` before `tsc`. Provider docs are often incomplete (Mistral shows "-" for some cached prices, Groq gives a 128–1024 range for the cache minimum, DeepSeek has no mid-tier model and peak/off-peak prices), so I wrote explicit rules that always pick the option that can't inflate savings.
**Stuck on:** Vitest 5 needs `@types/node` ≥22; the scaffold pins `^20`, so I bumped it to `^24`. The production build failed on `crypto.randomUUID()` because Cache Components forbids random values while prerendering; fixed by creating the draft store only in the browser, with a `null` server snapshot for `useSyncExternalStore`.
**Assumptions:** Day 1 = 2026-12-19 (the day the brief was received). DeepSeek's peak-hour price is used as its list price.
**Tomorrow:** Model quality tiers (`MODEL_TIERS.md`) and the deterministic cost engine with its tests.

## Day 2 — 2026-12-20

## Day 3 — 2026-12-21

## Day 4 — 2026-12-22

## Day 5 — 2026-12-23

## Day 6 — 2026-12-24
