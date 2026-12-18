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

_TODO (Phase 7): system diagram, data flow from plain-English input to final report, LLM cost & latency bounds, 10,000 reports/day._
