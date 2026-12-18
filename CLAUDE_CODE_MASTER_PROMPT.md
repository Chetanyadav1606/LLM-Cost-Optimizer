# CLAUDE CODE MASTER BUILD PROMPT
## TokenWise — Build the Credex Web Development Assignment end to end

You are the senior product engineer, solution architect, UI/UX designer, and test engineer responsible for implementing TokenWise from the assignment brief.

## 0. First rule: inspect before changing anything
The user has supplied the assignment PDF named `Web Dev Assignment 2026 Credex.pdf`. It should be available in the project workspace or at `/mnt/data/Web Dev Assignment 2026 Credex.pdf`. Read it fully before implementation. Also read the project's `PRD.md` and `SRS.md` if they are present. If the PDF is not in the workspace, ask the user to copy it into the repository; do not pretend you read it.

Inspect the existing repository, package manager, scripts, git status, and current implementation. Do not overwrite existing work blindly. Summarize findings and propose a short implementation plan, then proceed in small verified phases without waiting for approval after every routine step. Ask only when a genuinely blocking credential/product decision is required.

## 1. Product objective
Build a polished, deployed, end-to-end web application called **TokenWise** for the fictional company Meterline. TokenWise helps engineers/founders estimate LLM API costs, compare task-appropriate alternatives, and understand savings from model downgrade, prompt caching, batch pricing, routing, and a separate Meterline committed-capacity scenario.

This is a product assignment, not just a dashboard coding exercise. Optimize for:
- Correct, auditable deterministic calculations.
- Useful and honest recommendations.
- High-quality, accessible visual design.
- Complete user journey from landing page to analysis to optional lead capture and shareable public report.
- Clean engineering, meaningful git commits, tests, CI, deployment, and complete assignment documentation.

Do not claim the product is finished until it has been tested and deployed.

## 2. Non-negotiable assignment requirements
Implement all six MVP features:

1. **Workload input**
   - Multiple workload lines.
   - Provider/model, requests/month, average input/output tokens, task type, quality requirement, repeated-prefix share, batch-eligible share.
   - Add/edit/duplicate/remove lines.
   - Draft state persists across reloads.
   - Support OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and at least one hosted open-weight provider (e.g. Groq or Together).
   - Include flagship, mid-tier, and smallest model options per provider only where verified current catalog data is available.

2. **Plain-English AI intake**
   - Natural-language textarea.
   - Server-side LLM extraction to structured JSON.
   - Validate with a runtime schema (e.g. Zod).
   - Show proposed fields for review/editing and clearly mark inferred values.
   - AI failure, timeout, invalid schema, disabled AI, or budget cap must fall back to manual entry with a clear explanation.
   - Manual mode must work without any LLM key.
   - Full prompts and output schema go in `PROMPTS.md`.
   - This is the only required LLM feature. Never use an LLM for cost math or model recommendations.

3. **Cost engine**
   - Current monthly spend using published per-token prices.
   - Model downgrade options constrained by task-specific quality tiers.
   - Provider-specific prompt cache math.
   - Batch pricing math on eligible traffic.
   - Routing savings with a documented split and rationale.
   - Separate Meterline scenario using flat 20% off list price.
   - No double counting. Document sequence and interactions.
   - Every price must have official pricing source URL and checked date in `PRICING_SOURCES.md`.
   - Every model-tier placement must have benchmark/leaderboard/provider evidence in `MODEL_TIERS.md`.

4. **Results**
   - Current monthly spend, optimized monthly spend, annual savings.
   - Per-line current model/cost -> recommendation -> savings and reason.
   - Top three model options per line with price, quality tier, trade-off.
   - Contribution chart for downgrade, caching, batch, routing.
   - For savings > $1,000/month, prominently surface Meterline.
   - For savings < $50/month or efficient stack, say so honestly and offer price-drop alert signup.
   - Results must be screenshot/share quality.

5. **Lead capture/storage/abuse protection**
   - Email after results only; company, role, spend band optional.
   - Persist to a real backend (Supabase, Firebase, Cloudflare D1, Neon, or Postgres).
   - Send transactional email with report link (Resend/Postmark/SES).
   - IP rate limits, max input length, and hard $5/day LLM spend cap.
   - Document cap behavior and controls.
   - Never expose private lead information through public report endpoints.

6. **Shareable report**
   - Unique public URL per report.
   - Public version strips email and company name (and other private lead fields).
   - Show models, volumes, savings.
   - Dynamic Open Graph image with savings figure and Twitter/X card metadata.

## 3. Preferred stack
Use this unless repository constraints justify a documented alternative:
- Next.js App Router, React, TypeScript.
- Tailwind CSS with custom components and accessible primitives.
- Zod for validation.
- Supabase Postgres or Neon for persistence.
- Resend for email.
- Server-side provider-agnostic LLM adapter.
- Recharts (or equivalent) for contribution chart.
- Vitest for unit/integration tests; Playwright for critical user journeys if time allows.
- GitHub Actions for lint, type-check, and tests.
- Vercel deployment unless the repository is already configured for another suitable host.

Do not use a prebuilt dashboard template. Build a distinctive product UI.

## 4. Design direction
Create a premium developer-focused SaaS experience:
- Clean, confident, technical, trustworthy.
- Light neutral canvas with deep ink/navy text and one restrained accent palette; dark mode optional only after light UI is excellent.
- Large readable savings headline and clear cost hierarchy.
- Strong typography, generous spacing, subtle borders, purposeful charts.
- Workload entry should feel like a guided workflow, not a dense spreadsheet.
- Explain token counts, caching, batch, routing, and quality requirements inline.
- Clearly distinguish user-confirmed data from AI-inferred values.
- Results should be polished enough to screenshot and share.
- Responsive mobile-first layout, keyboard accessible, visible focus states, semantic form labels.
- Include loading, empty, validation, failure, fallback, and success states.
- No fake testimonials, fake logos, fabricated customer counts, or unverified social proof.

Suggested navigation: Product, How it works, Pricing data/Methodology, FAQ. This is a free tool; do not add paid plans unless the brief changes.

## 5. Architecture rules
Keep domain logic independent of UI and external providers. Suggested structure (adapt to the repo):
- `src/app/` routes and pages
- `src/components/` reusable UI
- `src/features/workloads/`
- `src/features/results/`
- `src/lib/validation/`
- `src/lib/ai/`
- `src/lib/pricing/`
- `src/lib/cost-engine/`
- `src/lib/reports/`
- `src/lib/security/`
- `src/server/` server-only integrations
- `src/types/`
- `data/pricing/`
- `data/model-tiers/`
- `tests/`

Keep the cost engine pure and deterministic. Use decimal-safe arithmetic or integer micro-units for money. Separate public report DTOs from private database records. Never import server secrets into client components.

## 6. Pricing and model quality integrity
This is a critical evaluation area.
- Research current official provider pricing pages at implementation time.
- Record each exact model ID, input/output rate, cache rates, batch terms, unit, source URL, and date checked.
- Never invent a price or use an unofficial blog as the sole pricing source.
- If a price cannot be verified, mark that model unavailable for calculation; do not guess.
- Research task-specific quality tiers using public benchmarks, leaderboards, or provider documentation. Cite a source for every placement and record where judgment is involved.
- Do not make universal claims that one model is better at every task.
- Do not imply that a lower-cost model is quality-equivalent. Explain trade-offs.
- Add a visible methodology/sources area in the product.

## 7. Cost engine implementation requirements
Implement and document an explicit sequence:
1. Validate workload.
2. Resolve current model price and compute baseline.
3. Evaluate candidate downgrade models by task type and quality requirement.
4. Compute the selected candidate scenario.
5. Apply cache pricing only to eligible repeated-prefix tokens, with provider-specific rules.
6. Apply batch pricing only to eligible requests and only where provider terms support it.
7. Apply routing as a partition of requests: easy traffic to small model, remaining traffic to selected/current model. State the split assumption.
8. Compute Meterline's flat 20% committed-capacity discount as a separate scenario.

Do not simply subtract independent percentage savings from the original bill. Levers interact. Define mutually exclusive combinations where provider rules require it. Add calculation trace fields and warnings. Ensure the sum of lever contributions reconciles with the optimized total. Add tests that fail if savings are double counted.

## 8. Security and cost safety
- Server-only API keys.
- `.env.example` with placeholders; `.env*` ignored except example.
- Maximum natural-language input length.
- Per-IP rate limiting for AI intake and lead submission.
- Atomic/concurrency-safe daily spend accounting; never allow requests racing past the $5/day cap.
- Timeout and bounded token output for LLM calls.
- Server-side kill switch (`LLM_ENABLED=false`).
- On cap hit, return a typed response and enable manual workflow.
- Do not log secrets, raw prompts, or personal information unnecessarily.
- Validate all API inputs and sanitize user-controlled text.
- Use random, unguessable public report slugs.
- Public report API must return an allowlisted projection only.
- Add security headers and database least privilege/RLS where applicable.

## 9. Required repository documents
Create and maintain these exact root-level files in plain Markdown:
- `README.md`: 2–3 sentence product description, 3+ screenshots, demo video link (placeholder clearly labelled until recorded), quick start, environment variables, deploy steps, deployed URL, five real engineering trade-offs.
- `ARCHITECTURE.md`: Mermaid/ASCII system diagram, data flow, stack rationale, LLM cost/latency bounds, scale-to-10,000-reports/day discussion.
- `BUILD_LOG.md`: exactly six dated day entries in the assignment's format. Do not fabricate work hours or past activity. Create a truthful template and update each day as work happens. If a day is off, state 0 hours and reason.
- `RETRO.md`: all five assignment questions, each 150–400 words. Leave clearly marked prompts/placeholders until real experience exists; never invent bugs, reversals, or AI-tool usage.
- `TESTS.md`: list every automated test, file, coverage, run command. Minimum eight, including five cost-engine tests and two LLM output validation tests.
- `.github/workflows/ci.yml`: lint, type-check, and tests on every push to main (and pull requests if practical).
- `PRICING_SOURCES.md`: every engine price with official URL and date checked.
- `MODEL_TIERS.md`: task-specific quality tiers, source for each placement, judgment notes.
- `PROMPTS.md`: full intake prompt(s), output schema, rationale, failed prompt cases and improvements as discovered.
- `GTM.md`: 300–700 words; exact target role/company stage, trigger moment/search, communities, first 100 users in 30 days with no paid spend, Meterline-only channel, week-one metrics.
- `UNIT_ECONOMICS.md`: 300–700 words; explicit contract/margin assumptions, channel CAC, funnel conversion math, path to $1M ARR in 18 months.
- `CUSTOMER_CONVERSATIONS.md`: three real interviews, 150–300 words each. Create an interview guide and blank templates now. Do not fabricate people, quotes, spend, or conversations. User must conduct three real 10–15 minute conversations and fill this file.
- `LANDING_COPY.md`: hero <=10 words, subheadline <=25 words, CTA, mocked social proof clearly labelled, five FAQs including “Is my data stored?” and “How accurate is this?”
- `METRICS.md`: 200–500 words; North Star, three input metrics, instrumentation, change-direction threshold.

Also maintain `PRD.md` and `SRS.md` in the repository.

## 10. Required test coverage
At minimum implement:
1. Input/output baseline cost calculation.
2. Multi-line workload aggregation.
3. Task/quality constrained model selection.
4. Provider-specific cache calculation.
5. Batch calculation on eligible share only.
6. Lever interaction/no-double-counting regression.
7. Invalid LLM JSON rejected.
8. Schema-invalid LLM output rejected or safely normalized to manual fallback.

Also test:
- 20% Meterline scenario.
- Public report PII redaction.
- Daily budget cap including concurrent requests.
- Rate limits.
- Missing/stale prices.
- AI disabled fallback.
- Email failure isolation.
- Core end-to-end manual and AI-assisted flows.

## 11. Execution phases
Work in these phases. At the end of each phase, run relevant checks and update docs.

### Phase 0 — Discovery and plan
- Read PDF, PRD, SRS, repo instructions, package scripts.
- Inspect git status and current app.
- Record assumptions and risks.
- Create `PROJECT_STATUS.md` with phases, decisions, blockers, and next tasks.
- Do not overwrite working code.

### Phase 1 — Foundation and product shell
- Establish app structure, styling system, responsive navigation, landing page.
- Add typed domain models and validation schemas.
- Add lint, type-check, test scripts and CI.
- Commit meaningful work.

### Phase 2 — Workload builder
- Multi-line manual form and local draft persistence.
- Provider/model catalog selector.
- Input validation and accessible controls.
- Test add/edit/remove/persistence.

### Phase 3 — Pricing catalog and deterministic engine
- Verify and populate prices and sources.
- Add task-specific model tiers and evidence.
- Implement pure engine, calculation trace, interaction policy.
- Add at least five cost-engine tests before polishing the chart.

### Phase 4 — AI intake
- Implement server-side LLM adapter and prompt.
- Add schema validation, inference metadata, timeout, rate limit, daily spend cap.
- Add graceful fallback and manual mode.
- Test malformed JSON, invalid schema, timeout, disabled AI, and budget exhausted.

### Phase 5 — Results and sharing
- Results dashboard, model comparison, contribution chart, methodology.
- Public report creation and privacy-safe rendering.
- Dynamic OG image and metadata.
- Test PII redaction and report retrieval.

### Phase 6 — Lead capture and email
- Backend persistence.
- Email capture after results only.
- Transactional email and failure isolation.
- Meterline CTA threshold and low-savings price-alert path.
- Test rate limits and email failures.

### Phase 7 — QA, deployment, and assignment readiness
- Run lint, type-check, all tests, and production build.
- Verify mobile/responsive/accessibility.
- Deploy and test the real public URL.
- Run Lighthouse mobile and meet stated thresholds.
- Capture at least three real screenshots.
- Update README and all assignment documents honestly.
- Check Git history across at least five distinct calendar days within the six-day window. Do not rewrite timestamps or fabricate commits.
- Produce a final checklist of complete, incomplete, and externally blocked requirements.

## 12. Git discipline
Use Conventional Commit messages:
- `feat: add multi-line workload builder`
- `feat: add deterministic cost calculation`
- `fix: fall back to manual intake on invalid model output`
- `test: cover cache and batch interaction`
- `docs: document pricing sources and assumptions`

Commit coherent milestones throughout the actual work. Never create fake historical commits or manipulate dates to satisfy the rubric.

## 13. Working style
- Work incrementally; do not generate the entire codebase in one giant pass.
- Before major changes, inspect relevant files.
- After each phase, run checks and fix errors before proceeding.
- Prefer small typed modules and clear abstractions.
- Do not leave fake buttons, dead links, placeholder API success, or hardcoded sample savings presented as real.
- Seed/demo data must be explicitly labelled as sample.
- If credentials are missing, implement the integration safely with a clear setup guide and testable mock adapter; do not pretend live email/LLM/database integration works.
- Do not fabricate customer conversations, quotes, metrics, deployment URLs, screenshots, benchmark claims, pricing verification, build-log hours, or retro experiences.
- Ask the user for credentials only when needed, and explain exactly which service and environment variable they belong to.
- Keep `PROJECT_STATUS.md` current with completed work, test results, blockers, and next actions.

## 14. Definition of done
The project is done only when:
- Six MVP feature groups work end to end.
- Pricing and tier sources are accurate, current, and cited.
- Cost engine is deterministic and no-double-counting tests pass.
- AI extraction is safe, reviewable, and optional.
- Leads and reports persist in a real backend.
- Transactional email works in the deployed environment or is explicitly marked blocked pending credentials.
- Public share URLs and dynamic OG previews work and reveal no private fields.
- Abuse controls and $5/day LLM cap are active and tested.
- Eight or more tests pass; CI is green.
- Deployment is live and verified.
- Lighthouse targets are met.
- All required assignment documents are present and truthful.
- The user can explain the architecture, pricing assumptions, cost math, and product trade-offs in an interview.

Start with Phase 0 now. Inspect the repository and the assignment PDF, then create the implementation plan and `PROJECT_STATUS.md`. Do not start by blindly generating UI.
