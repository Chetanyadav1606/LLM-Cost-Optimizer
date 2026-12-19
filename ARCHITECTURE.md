# ARCHITECTURE

> Draft — the full write-up (final diagram, data flow, LLM cost/latency bounds, scaling to 10,000 reports/day) is completed in Phase 7. The current plan lives in `PROJECT_STATUS.md` §4.

## Stack (current)

- **Next.js 16 (App Router) + React 19 + TypeScript (strict).** One deployable gives server-rendered pages (fast first paint for Lighthouse, real OG tags for share links), server-only route handlers (the LLM key never reaches the browser) and `next/og` for dynamic share images. Chosen over a Vite SPA because a SPA would need a separate backend for the LLM key and couldn't render per-report link previews without one.
- **Tailwind CSS v4** with hand-built components — no dashboard template.
- **Zod** — one set of schemas validates the form, every API boundary and the LLM's JSON output.
- **decimal.js** — money maths without floating-point drift; prices are stored as decimal strings.
- **Vitest** — unit and route-level tests. **GitHub Actions** — lint, format, type-check, test, build.

## Module boundaries

```
src/lib/domain/       schemas + types shared everywhere (no I/O)
src/lib/cost-engine/  pure, deterministic pipeline (Phase 3) — never calls an LLM
src/lib/ai/           intake extractor behind an interface (Phase 4)
src/server/           database, email, report repository (Phase 5–6)
data/                 versioned pricing + model-tier JSON, each record cited
```

## Cost engine (Phase 3)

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

_TODO (Phase 7): system diagram, data flow from plain-English input to final report, LLM cost & latency bounds, 10,000 reports/day._
