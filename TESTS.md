# TESTS

Run everything once: `npm test` (Vitest). Postgres integration tests (skipped without a database): `node --env-file=.env.production.local node_modules/vitest/vitest.mjs run tests/integration`. Watch mode: `npm run test:watch`. Run one file: `npx vitest run tests/workloads/draft.test.ts`. CI runs `npm test` on every push to `main` and on pull requests.

Assignment minimum: 8 tests, of which ≥5 on the cost engine (including one proving levers are not double-counted) and ≥2 on validating LLM output. Covered: **21 cost-engine tests** (no double counting: "prices caching on the replacement model, not on the model being replaced" and "reconciles every lever combination"), **8 LLM-output validation tests** (`tests/intake/normalize-intake.test.ts`) plus 10 intake-handler tests.

**Total: 113 tests in 15 files.** 110 run with `npm test` and pass; the 3 Postgres integration tests run only with `DATABASE_URL` set and passed against the production Neon database on 2026-12-19.

## Domain schemas

| File                                   | Test                                                         | What it covers                                                         |
| -------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------- |
| `tests/domain/workload-schema.test.ts` | accepts a complete, valid line                               | Happy-path workload line validation                                    |
|                                        | rejects zero or fractional request counts                    | `requestsPerMonth` must be a positive integer                          |
|                                        | rejects percentages outside 0–100                            | Prefix and batch shares are bounded                                    |
|                                        | rejects unknown task types and quality requirements          | Enums match the six task types and three quality levels from the brief |
|                                        | accepts field origins marking AI-inferred values             | Inferred-value markers used by AI intake review                        |
|                                        | rejects origin markers for fields that are not tracked       | The origin map can't carry arbitrary keys                              |
|                                        | requires at least one line                                   | Empty workloads are invalid                                            |
| `tests/domain/catalog-schema.test.ts`  | accepts a record with a source URL and checked date          | Every price record must be traceable                                   |
|                                        | rejects prices that are not decimal strings                  | Prices stay exact strings (no float drift, no negatives)               |
|                                        | rejects a record without a valid source URL or checked date  | Source and date are mandatory                                          |
|                                        | requires cache read pricing when caching is marked supported | The cache lever can't run on missing data                              |

## Pricing catalog

| File                                  | Test                                                                      | What it covers                                             |
| ------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `tests/domain/catalog-loader.test.ts` | rejects a model filed under the wrong provider                            | Loader integrity check                                     |
|                                       | rejects duplicate model ids within a provider                             | Loader integrity check                                     |
|                                       | summarises for the browser without prices, ordered flagship → mid → small | Prices never reach the client; selector order              |
| `tests/domain/catalog-data.test.ts`   | covers the six providers the brief requires                               | OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq present |
|                                       | has a flagship and a smallest model for every provider                    | Brief's per-provider coverage                              |
|                                       | explains any provider that is missing a mid-tier model                    | Gaps are documented, not hidden (DeepSeek)                 |
|                                       | cites an official source and check date for every price                   | Every base, cache and batch price has an HTTPS source      |

## Workload builder

| File                                                    | Test                                                                  | What it covers                                                           |
| ------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `tests/workloads/parse-quantity.test.ts`                | parses 8 formats ("40,000", "40k", "1.2M", …)                         | Friendly number entry                                                    |
|                                                         | rejects 7 malformed inputs ("", "-5", "1e3", …)                       | No silent misreads                                                       |
| `tests/workloads/draft.test.ts`                         | adds, duplicates (right after the source) and removes lines           | Reducer line management                                                  |
|                                                         | never removes the last remaining line                                 | Form never becomes empty                                                 |
|                                                         | caps the workload at 20 lines                                         | Abuse/size limit                                                         |
|                                                         | clears the model when the provider changes                            | No provider/model mismatch                                               |
|                                                         | marks an AI-inferred field as user-confirmed once edited              | Inferred → user origin tracking                                          |
|                                                         | converts a filled draft into a typed workload line                    | Draft → validated `WorkloadLine`                                         |
|                                                         | reports a message for each missing or invalid field                   | Field-level error messages                                               |
|                                                         | rejects fractional request counts and models missing from the catalog | Catalog-aware validation                                                 |
| `tests/workloads/draft-store.test.ts`                   | persists every change and restores it in a new store                  | **Form state survives reloads**                                          |
|                                                         | ignores corrupt or schema-invalid stored data and starts fresh        | Untrusted localStorage can't crash the page                              |
|                                                         | keeps working in memory when storage throws                           | Private mode / quota errors                                              |
|                                                         | notifies subscribers on change but not on no-op actions               | Store contract for `useSyncExternalStore`                                |
| `tests/workloads/workload-builder.test.tsx` (happy-dom) | restores the draft after a remount (simulated page reload)            | End-to-end persistence through the real component                        |
|                                                         | shows field errors and focuses the first invalid field on submit      | Accessible error handling (`role=alert`, `aria-invalid`, focus)          |
|                                                         | calculates and shows the estimate for a fully filled workload         | Builder → real engine → results summary                                  |
|                                                         | keeps the inputs and shows a clear error when the calculation fails   | Failure path keeps the user's work                                       |
|                                                         | duplicates and removes a workload by its name                         | Accessible button names; last line can't be removed                      |
|                                                         | fills the form from plain English for review, without calculating     | AI proposals land in the form with badges and notes; no auto-calculation |
|                                                         | shows the AI failure message and keeps the manual form usable         | Fallback to manual entry                                                 |

## Model tiers

| File                               | Test                                                            | What it covers           |
| ---------------------------------- | --------------------------------------------------------------- | ------------------------ |
| `tests/domain/model-tiers.test.ts` | loads the committed tiers, each with at least one evidence link | Every placement is cited |
|                                    | rates every provider's flagship model for chat                  | Coverage                 |
|                                    | returns null for a model with no placement                      | Unrated stays unrated    |
|                                    | rejects placements for models missing from the pricing catalog  | Data integrity           |
|                                    | rejects duplicate placements and placements without evidence    | Data integrity           |

## Cost engine

| File                                | Test                                                                                 | What it covers                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| `tests/cost-engine/analyze.test.ts` | prices input and output tokens from the per-1M list prices                           | Baseline cost formula                                         |
|                                     | aggregates several lines and annualises savings                                      | Totals across lines, ×12                                      |
|                                     | throws for a model that is not in the catalog                                        | No silent zero-cost lines                                     |
|                                     | keeps a frontier requirement on the only frontier-rated model                        | Quality requirement is respected                              |
|                                     | 'good enough' moves to the cheapest frontier-or-strong model                         | Tier eligibility                                              |
|                                     | 'cheapest that works' may use a basic-tier model, but only one rated for the task    | Unrated models never recommended                              |
|                                     | warns when the current model is rated below the stated requirement                   | Honest warnings                                               |
|                                     | lists up to three alternatives with price, tier and a trade-off                      | Alternatives list                                             |
|                                     | uses the provider's read and write prices on the repeated prefix                     | Cache maths with write premium                                |
|                                     | charges the normal input price for cache misses when there is no write premium       | Cache maths without write price                               |
|                                     | skips caching below the provider's minimum prefix or at sparse traffic               | Cache eligibility rules                                       |
|                                     | applies batch rates only to the share of requests that can wait                      | Batch maths                                                   |
|                                     | stacks batch with caching only where the provider documents it                       | Conservative stacking                                         |
|                                     | partitions requests between the current model and a cheaper same-provider model      | Routing maths                                                 |
|                                     | prices caching on the replacement model, not on the model being replaced             | **No double counting** across levers                          |
|                                     | gives no caching savings when the replacement model has no caching                   | Lever interaction                                             |
|                                     | reconciles every lever combination and never optimises below zero                    | **Lever savings sum exactly to baseline − optimized** (sweep) |
|                                     | is a separate flat 20% off the optimised spend, never mixed into the optimised total | Meterline committed-capacity scenario                         |
|                                     | returns identical output for identical input                                         | Determinism                                                   |
|                                     | explains each line in one sentence and traces every lever in order                   | Explanation + trace                                           |
|                                     | says so honestly when nothing can be saved                                           | Already-efficient case                                        |

## Analyze API

| File                                        | Test                                                      | What it covers                 |
| ------------------------------------------- | --------------------------------------------------------- | ------------------------------ |
| `tests/cost-engine/analyze-request.test.ts` | returns a deterministic analysis for a valid workload     | 200 path                       |
|                                             | rejects malformed JSON with 400                           | Bad JSON                       |
|                                             | rejects schema-invalid workloads with 422 and field paths | Zod errors surface field paths |
|                                             | rejects models missing from the catalog with 422          | Unknown model                  |
|                                             | rejects oversized bodies with 413                         | 64 KB body cap                 |

## AI intake

| File                                    | Test                                                                               | What it covers                                                      |
| --------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `tests/intake/normalize-intake.test.ts` | rejects output that is not JSON                                                    | **LLM output validation:** prose instead of JSON is discarded       |
|                                         | rejects JSON that doesn't match the schema                                         | **LLM output validation:** wrong types, unknown enums, missing keys |
|                                         | treats an empty extraction as a failure so the user falls back to the form         | Empty output → manual form                                          |
|                                         | converts a valid line into an editable draft line with origins                     | Stated vs inferred field origins                                    |
|                                         | blanks models that aren't in the catalog instead of guessing                       | No invented models or prices                                        |
|                                         | fixes a wrong provider when the model id is unambiguous                            | Catalog matching                                                    |
|                                         | blanks out-of-range numbers and fills missing optional fields as inferred defaults | Range checks; defaults marked inferred                              |
|                                         | caps the number of lines and says so                                               | 20-line cap                                                         |
| `tests/intake/handle-intake.test.ts`    | returns proposed lines for review and records the actual spend                     | Happy path; reservation settled to actual cost                      |
|                                         | rejects descriptions that are empty or too long before calling the model           | Input length limits, no spend                                       |
|                                         | falls back to manual entry when AI is disabled or unpriced                         | Kill switch; unpriced model never runs                              |
|                                         | discards malformed model output and charges the budget for it                      | Invalid output → fallback; spend still counted                      |
|                                         | tells the user when no workload was found (e.g. off-topic or injected text)        | Prompt-injection / off-topic handling                               |
|                                         | reports a timeout as its own error                                                 | Timeout path                                                        |
|                                         | does not charge the budget for provider 5xx errors                                 | Spend accounting on provider failure                                |
|                                         | refuses once the daily budget is used up                                           | **$5/day cap**                                                      |
|                                         | never lets concurrent requests reserve more than the cap                           | **Concurrency-safe budget** (40 parallel calls)                     |
|                                         | rate-limits by client after 5 requests a minute                                    | Per-IP rate limit                                                   |

## Reports and leads

| File                                      | Test                                                                    | What it covers                                          |
| ----------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------- |
| `tests/reports/reports-and-leads.test.ts` | stores a report with server-computed numbers and returns its public URL | Client can't forge stored numbers                       |
|                                           | refuses to save when no persistent storage is configured                | No silent data loss in production                       |
|                                           | returns a public report without internal ids or any lead details        | **Public DTO redaction** (email, company, ids, IP hash) |
|                                           | returns null for unknown or malformed slugs                             | Slug validation                                         |
|                                           | saves a valid lead and sends the report link                            | Lead capture + email                                    |
|                                           | rejects invalid emails, unknown reports and oversized fields            | Lead validation and length limits                       |
|                                           | keeps the lead when the email provider fails                            | Email failure isolation                                 |
|                                           | silently drops honeypot submissions                                     | Bot control                                             |
|                                           | rate-limits lead submissions per client                                 | Per-IP rate limit on leads                              |

## Postgres integration (needs `DATABASE_URL`)

| File                                        | Test                                                     | What it covers                          |
| ------------------------------------------- | -------------------------------------------------------- | --------------------------------------- |
| `tests/integration/postgres-stores.test.ts` | never reserves past the cap under 30 concurrent requests | Atomic budget `UPDATE` on real Postgres |
|                                             | counts rate-limit hits atomically                        | Concurrent counter upserts              |
|                                             | round-trips a report and stores a lead against it        | Report and lead persistence             |
