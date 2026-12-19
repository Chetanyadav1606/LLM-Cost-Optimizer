# TESTS

Run everything once: `npm test` (Vitest). Watch mode: `npm run test:watch`. Run one file: `npx vitest run tests/workloads/draft.test.ts`. CI runs `npm test` on every push to `main` and on pull requests.

Assignment minimum: 8 tests, of which ≥5 on the cost engine (including one proving levers are not double-counted) and ≥2 on validating LLM output. Cost engine: 21 tests in `tests/cost-engine/analyze.test.ts` (double counting: "prices caching on the replacement model, not on the model being replaced" and "reconciles every lever combination"). _The LLM-validation suite arrives in Phase 4._

**Total: 81 tests in 11 files, all passing.**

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

| File                                                    | Test                                                                  | What it covers                                                  |
| ------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------- |
| `tests/workloads/parse-quantity.test.ts`                | parses 8 formats ("40,000", "40k", "1.2M", …)                         | Friendly number entry                                           |
|                                                         | rejects 7 malformed inputs ("", "-5", "1e3", …)                       | No silent misreads                                              |
| `tests/workloads/draft.test.ts`                         | adds, duplicates (right after the source) and removes lines           | Reducer line management                                         |
|                                                         | never removes the last remaining line                                 | Form never becomes empty                                        |
|                                                         | caps the workload at 20 lines                                         | Abuse/size limit                                                |
|                                                         | clears the model when the provider changes                            | No provider/model mismatch                                      |
|                                                         | marks an AI-inferred field as user-confirmed once edited              | Inferred → user origin tracking                                 |
|                                                         | converts a filled draft into a typed workload line                    | Draft → validated `WorkloadLine`                                |
|                                                         | reports a message for each missing or invalid field                   | Field-level error messages                                      |
|                                                         | rejects fractional request counts and models missing from the catalog | Catalog-aware validation                                        |
| `tests/workloads/draft-store.test.ts`                   | persists every change and restores it in a new store                  | **Form state survives reloads**                                 |
|                                                         | ignores corrupt or schema-invalid stored data and starts fresh        | Untrusted localStorage can't crash the page                     |
|                                                         | keeps working in memory when storage throws                           | Private mode / quota errors                                     |
|                                                         | notifies subscribers on change but not on no-op actions               | Store contract for `useSyncExternalStore`                       |
| `tests/workloads/workload-builder.test.tsx` (happy-dom) | restores the draft after a remount (simulated page reload)            | End-to-end persistence through the real component               |
|                                                         | shows field errors and focuses the first invalid field on submit      | Accessible error handling (`role=alert`, `aria-invalid`, focus) |
|                                                         | calculates and shows the estimate for a fully filled workload         | Builder → real engine → results summary                         |
|                                                         | keeps the inputs and shows a clear error when the calculation fails   | Failure path keeps the user's work                              |
|                                                         | duplicates and removes a workload by its name                         | Accessible button names; last line can't be removed             |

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
