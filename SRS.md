# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
## TokenWise — LLM Cost Intelligence & Optimization Platform

**Version:** 1.0  
**Status:** Implementation baseline  
**Primary implementation language:** TypeScript

---

## 1. Introduction

### 1.1 Purpose
This SRS defines the functional, interface, data, security, and quality requirements for TokenWise, a web application that estimates LLM workload costs and recommends defensible optimization opportunities.

### 1.2 Scope
The system accepts workload information manually or through a natural-language LLM extraction flow, calculates costs using deterministic code, displays recommendations, stores optional leads/reports, and exposes privacy-safe shareable reports.

### 1.3 Definitions
- **Workload line:** One workload/task using a specific current provider/model.
- **Input tokens:** Tokens sent to a model per request.
- **Output tokens:** Tokens generated per request.
- **Repeated prefix:** Portion of input tokens potentially eligible for prompt caching.
- **Batch-eligible traffic:** Portion of requests that can wait up to 24 hours.
- **Quality tier:** Task-specific evidence-based grouping of models.
- **List price:** Public provider price before the Meterline scenario discount.
- **Lever:** A cost optimization mechanism such as downgrade, cache, batch, or routing.
- **Public report:** Shareable report representation without private lead data.

## 2. Overall description

### 2.1 User classes
1. Anonymous visitor: creates and views an analysis.
2. Report owner/lead: optionally saves a report using email.
3. Public report viewer: opens a shared report without editing it.
4. Operator/developer: maintains pricing data, model-tier evidence, and service configuration.

### 2.2 Operating environment
- Modern desktop and mobile browsers.
- Next.js-compatible hosting such as Vercel, Netlify, or Cloudflare.
- Managed relational database such as Supabase Postgres or Neon.
- Server-side LLM provider API.
- Transactional email provider.
- GitHub Actions CI.

### 2.3 Design constraints
- Use React-based Next.js with TypeScript unless a documented reason justifies another allowed stack.
- No website builders or prebuilt dashboard templates.
- No secrets in client bundles or repository.
- LLM requests must execute server-side.
- LLM usage must be capped at $5 per calendar day.
- Cost and recommendation calculations must be deterministic.
- Use official provider pricing sources and public benchmark/provider evidence.
- Keep the MVP usable without the LLM service.

### 2.4 Assumptions and dependencies
- Public provider pricing pages are accessible to the developer.
- Pricing and model availability may change; the project must record a checked date and source URL.
- Provider batch/cache rules differ; unsupported levers must be disabled rather than assumed.
- Email and database services may be unavailable temporarily; the UI must communicate failures.
- User-provided workload data is an estimate, not a billing export unless imported in a future bonus feature.

## 3. System architecture requirements

### 3.1 Logical components
1. Web client: landing page, workload editor, AI intake, results, lead form, public report.
2. Application API: validation, report orchestration, lead capture, public report retrieval.
3. Intake service: prompt construction, LLM call, structured-output validation.
4. Pricing catalog: provider/model prices, cache/batch terms, source metadata.
5. Model-tier catalog: task-specific quality tiers and evidence links.
6. Cost engine: deterministic calculation pipeline.
7. Persistence layer: reports, leads, pricing metadata as appropriate.
8. Email service: transactional report link delivery.
9. Abuse controls: rate limiter, input limits, daily LLM budget guard.
10. OG renderer: dynamic share-card image and metadata.

### 3.2 Suggested technology choices
- Next.js App Router + React + TypeScript.
- Tailwind CSS and accessible headless/shadcn primitives (customized; not a dashboard template).
- Zod for runtime schemas.
- Recharts or another lightweight chart library.
- Supabase Postgres or Neon for persistence.
- Resend for transactional email.
- Provider-agnostic server-side LLM adapter.
- Vitest for unit/integration tests; Playwright for critical end-to-end flows.
- GitHub Actions for CI.

Document final choices and trade-offs in `ARCHITECTURE.md`.

## 4. Functional requirements

### 4.1 Workload editor
**REQ-WL-001:** The system shall allow a user to create multiple workload lines.  
**REQ-WL-002:** Each line shall include provider, model, monthly requests, input tokens, output tokens, task type, quality requirement, repeated-prefix percentage, and batch-eligible percentage.  
**REQ-WL-003:** The system shall validate required fields, numeric ranges, and percentage bounds.  
**REQ-WL-004:** The system shall support adding, editing, duplicating, and deleting lines.  
**REQ-WL-005:** The system shall persist draft state across page reloads.  
**REQ-WL-006:** The UI shall explain token and percentage inputs.

### 4.2 AI intake
**REQ-AI-001:** The system shall accept a plain-English workload description.  
**REQ-AI-002:** The server shall send the description to a configured LLM provider using a versioned prompt.  
**REQ-AI-003:** The LLM shall return structured JSON conforming to a schema.  
**REQ-AI-004:** The server shall validate the output before returning it to the client.  
**REQ-AI-005:** The UI shall show extracted fields for user review and editing before analysis.  
**REQ-AI-006:** Inferred values shall be visibly marked with explanatory notes.  
**REQ-AI-007:** Invalid output, timeout, provider failure, disabled AI, or budget exhaustion shall trigger a clear manual-entry fallback.  
**REQ-AI-008:** The LLM shall not calculate costs, select final recommendations, or fabricate pricing/benchmark facts.  
**REQ-AI-009:** The endpoint shall enforce input length, IP rate limits, timeout, and daily spend limits.

### 4.3 Pricing and model catalog
**REQ-CAT-001:** The catalog shall include OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and at least one hosted open-weight provider.  
**REQ-CAT-002:** Where verified data is available, each provider shall include flagship, mid-tier, and smallest model options.  
**REQ-CAT-003:** Each price record shall include provider, model identifier, input price, output price, currency, unit basis, source URL, checked date, and applicable notes.  
**REQ-CAT-004:** Cache and batch pricing shall be represented separately from standard input/output pricing.  
**REQ-CAT-005:** Missing or unverified prices shall not be silently invented.  
**REQ-CAT-006:** Model-tier entries shall be task-specific and cite benchmark, leaderboard, or provider documentation evidence.  
**REQ-CAT-007:** Catalog data shall be versioned or date-stamped so a report can explain which assumptions were used.

### 4.4 Cost engine
**REQ-COST-001:** The engine shall calculate current monthly input and output token cost for each workload line.  
**REQ-COST-002:** The engine shall identify eligible downgrade candidates that meet the selected task-specific quality requirement.  
**REQ-COST-003:** The engine shall calculate cache savings only for eligible repeated-prefix tokens and supported provider/model cache terms.  
**REQ-COST-004:** The engine shall calculate batch savings only for traffic eligible to wait and supported by provider terms.  
**REQ-COST-005:** The engine shall calculate routing savings using a documented easy-request share and explicit model split.  
**REQ-COST-006:** The engine shall calculate a separate committed-capacity scenario using the assignment's flat 20% discount assumption.  
**REQ-COST-007:** The engine shall apply optimization levers in a documented sequence.  
**REQ-COST-008:** The engine shall prevent double counting by applying each lever to the remaining eligible spend/traffic after prior transformations.  
**REQ-COST-009:** The engine shall return a calculation trace containing inputs, formula/assumption identifiers, eligibility, and intermediate totals.  
**REQ-COST-010:** The engine shall be pure/deterministic for identical inputs and catalog versions.  
**REQ-COST-011:** The engine shall return warnings for unsupported, unavailable, stale, or uncertain price data.  
**REQ-COST-012:** The engine shall never claim guaranteed output equivalence.

### 4.5 Results
**REQ-RES-001:** The results view shall show current monthly spend, optimized monthly spend, monthly savings, and annualized savings.  
**REQ-RES-002:** The results view shall show a per-line breakdown and explanation.  
**REQ-RES-003:** The results view shall compare up to three eligible model options per line.  
**REQ-RES-004:** The results view shall display quality tier and trade-off for each option.  
**REQ-RES-005:** The results view shall chart savings contributions from downgrade, caching, batch, and routing.  
**REQ-RES-006:** The committed-capacity scenario shall be shown separately from ordinary optimization.  
**REQ-RES-007:** Savings above $1,000/month shall surface the Meterline CTA.  
**REQ-RES-008:** Savings below $50/month or an efficient setup shall be described honestly and may offer price-drop alerts.  
**REQ-RES-009:** Results shall display source dates, assumptions, and limitations.

### 4.6 Leads, reports, and email
**REQ-LEAD-001:** The system shall offer email capture only after the user has seen results.  
**REQ-LEAD-002:** Company name, role, and monthly spend band shall be optional.  
**REQ-LEAD-003:** The system shall persist leads and saved reports in a real backend.  
**REQ-LEAD-004:** The system shall send a transactional email containing the report link.  
**REQ-LEAD-005:** Email failures shall not destroy a successfully calculated report.  
**REQ-LEAD-006:** Lead submission shall be rate-limited and validated.

### 4.7 Public report and sharing
**REQ-SHARE-001:** Each report shall have a unique, unguessable public slug.  
**REQ-SHARE-002:** Public report data shall include approved workload and savings fields.  
**REQ-SHARE-003:** Public report data shall exclude email, company name, role, and other private lead fields.  
**REQ-SHARE-004:** The report URL shall render useful Open Graph metadata and a dynamic savings image.  
**REQ-SHARE-005:** Twitter/X card metadata shall be included.  
**REQ-SHARE-006:** Public reports shall be read-only.

## 5. External interface requirements

### 5.1 User interface
Required screens:
- Landing page and product explanation.
- Workload analysis workspace.
- Manual workload editor.
- AI intake and extraction review state.
- Results dashboard.
- Save report/lead capture state.
- Public shareable report page.
- Error, empty, loading, and fallback states.

### 5.2 API interface (suggested contracts)
All request and response bodies must be runtime-validated. Exact routes may be adjusted if documented.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/intake/parse` | Parse plain-English workload into proposed structured lines |
| POST | `/api/analyze` | Validate workload and return deterministic analysis |
| POST | `/api/reports` | Persist a report and return public slug |
| GET | `/api/reports/:slug` | Return privacy-safe public report |
| POST | `/api/leads` | Save lead and trigger transactional email |
| GET | `/api/health` | Basic service health, without secret/config disclosure |

### 5.3 Third-party interfaces
- LLM provider API: server-side only; strict timeout and spend accounting.
- Database: parameterized/ORM access and least-privilege credentials.
- Email: transactional provider with verified sender configuration.
- Hosting: environment variables configured in deployment dashboard.
- Optional rate-limit store: database/Redis/managed KV depending on hosting.

## 6. Data requirements

### 6.1 WorkloadLine
Suggested fields:
- `id`: UUID
- `providerId`: string
- `modelId`: string
- `requestsPerMonth`: number
- `inputTokensPerRequest`: number
- `outputTokensPerRequest`: number
- `taskType`: enum
- `qualityRequirement`: enum
- `repeatedPrefixPercent`: number 0–100
- `batchEligiblePercent`: number 0–100
- `fieldOrigins`: optional map indicating user-entered or AI-inferred fields

### 6.2 PricingRecord
- `id`, `providerId`, `modelId`
- `inputUsdPerMillion`, `outputUsdPerMillion`
- cache write/read rates and eligibility notes
- batch rate/discount and eligibility notes
- `sourceUrl`, `checkedAt`, `version`, `notes`

### 6.3 ModelTierRecord
- `providerId`, `modelId`, `taskType`, `tier`
- evidence URL, evidence type, checked date, judgment note

### 6.4 AnalysisReport
- internal ID and public random slug
- created timestamp
- workload snapshot
- pricing/model-tier catalog versions
- current and optimized totals
- per-line results and calculation trace
- assumptions and warnings
- public-safe projection

### 6.5 Lead
- report ID
- email
- optional company, role, spend band
- consent/notification metadata where applicable
- created timestamp

### 6.6 Data privacy
- Never return Lead records from public report endpoints.
- Do not place secrets or private user information in public OG metadata.
- Minimize retention of raw natural-language descriptions.
- Validate and sanitize all user-controlled text.
- Document data retention and deletion behavior.

## 7. Cost calculation specification

### 7.1 Baseline formula
For a workload line:

`monthlyInputTokens = requestsPerMonth * inputTokensPerRequest`

`monthlyOutputTokens = requestsPerMonth * outputTokensPerRequest`

`inputCost = monthlyInputTokens / 1,000,000 * inputUsdPerMillion`

`outputCost = monthlyOutputTokens / 1,000,000 * outputUsdPerMillion`

`baselineCost = inputCost + outputCost`

### 7.2 Optimization sequence
Recommended deterministic sequence:
1. Validate workload and resolve current model price.
2. Calculate baseline cost.
3. Evaluate eligible model downgrade candidates against task-specific quality requirement.
4. Select and calculate the chosen model scenario (do not apply cache savings to the old model if the scenario replaced it).
5. Apply cache pricing to eligible repeated-prefix tokens, accounting for provider cache write/read rules and any minimum token/TTL constraints.
6. Apply batch pricing only to eligible requests and only if compatible with the selected scenario.
7. Apply routing to the explicitly defined easy-request share, using a documented split and ensuring traffic is partitioned rather than duplicated.
8. Calculate the Meterline committed-capacity scenario as a separate additional 20% reduction on eligible list-price spend. Do not combine it invisibly with the standard optimized total.

The exact ordering and interaction policy must be documented in `ARCHITECTURE.md` and tested. If provider rules make two levers mutually exclusive, do not stack them.

### 7.3 Output contract
Return:
- currency and rounding policy
- current monthly cost
- optimized monthly cost
- monthly and annual savings
- per-lever savings
- per-model comparison
- calculation trace
- assumptions
- source references and checked dates
- warnings/unsupported lever reasons

### 7.4 Accuracy rules
- Use decimal-safe arithmetic or integer micro-units; avoid floating-point drift in currency calculations.
- Store source prices at sufficient precision; round only for display.
- Do not infer cache/batch eligibility from a generic percentage alone.
- Do not compare quality tiers across unrelated tasks as if they were universal.
- If required price data is missing, mark the scenario unavailable rather than substituting a made-up value.

## 8. Security requirements
- Secrets only in server environment variables.
- Validate all incoming request bodies with schemas.
- Rate-limit `/api/intake/parse` and `/api/leads` by IP and add abuse controls.
- Enforce maximum request-body and prompt lengths.
- Enforce a hard daily LLM spend cap of $5 with an atomic/concurrency-safe budget check.
- Add request timeouts and safe error responses.
- Avoid logging raw prompts, emails, or secrets.
- Use unguessable public slugs.
- Separate private database models from public response DTOs.
- Apply appropriate database access policies and least privilege.
- Add security headers and HTTPS in deployment.
- Provide a server-side AI kill switch.

## 9. Reliability and performance
- Manual calculator must remain functional if AI provider is unavailable.
- Results should be computed locally/server-side without a model call.
- Database/email failures should be isolated and communicated.
- Use loading states and prevent duplicate submissions.
- Cache static catalog data where safe, with a clear freshness policy.
- Meet assignment Lighthouse thresholds on mobile.
- Avoid large client bundles and unnecessary hydration.

## 10. Testing requirements

Minimum assignment baseline: eight automated tests, including:
1. Baseline input/output cost calculation.
2. Multiple workload aggregation.
3. Cheapest eligible model respects task quality requirement.
4. Cache math follows provider-specific pricing.
5. Batch math applies only to eligible traffic.
6. No-double-counting interaction test.
7. Invalid LLM JSON/schema response rejected.
8. Missing/invalid inferred fields trigger review/fallback behavior.

Recommended additional tests:
- 20% committed-capacity scenario.
- $5 daily spend cap under concurrent requests.
- Public report redacts email/company.
- Rate-limit behavior.
- Zero and boundary values.
- Stale/missing price warning.
- Email provider failure does not erase report.
- End-to-end manual and AI-assisted journeys.

## 11. Deployment and configuration

Suggested environment variables (names may be adapted):
- `DATABASE_URL`
- `LLM_API_KEY`
- `LLM_BASE_URL` (if applicable)
- `LLM_MODEL`
- `LLM_ENABLED`
- `LLM_DAILY_BUDGET_USD=5`
- `RESEND_API_KEY`
- `EMAIL_FROM`
- `APP_BASE_URL`
- `RATE_LIMIT_STORE_URL` (if needed)
- `CRON_SECRET` (only if scheduled jobs are added)

Never commit `.env` files. Commit `.env.example` with placeholders only.

## 12. Acceptance criteria
The release is acceptable when:
- All PRD MVP requirements are implemented.
- All required catalog/source documents are populated with checked facts.
- Cost calculations are deterministic and explainable.
- All tests pass locally and in CI.
- Deployment is publicly reachable.
- No private information is exposed in public reports.
- LLM spend guard and fallback are verified.
- Mobile Lighthouse thresholds are met.
- Assignment-required documents are complete and honest.
