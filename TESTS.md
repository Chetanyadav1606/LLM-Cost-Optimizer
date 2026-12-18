# TESTS

Run everything once: `npm test` (Vitest). Watch mode: `npm run test:watch`. CI runs the same command on every push to `main` and on pull requests.

Assignment minimum: 8 tests, of which ≥5 on the cost engine (including one proving levers are not double-counted) and ≥2 on validating LLM output. _Cost-engine and LLM-validation suites arrive in Phases 3 and 4._

| File                                   | Test                                                         | What it covers                                                         |
| -------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------- |
| `tests/domain/workload-schema.test.ts` | accepts a complete, valid line                               | Happy-path workload line validation                                    |
|                                        | rejects zero or fractional request counts                    | `requestsPerMonth` must be a positive integer                          |
|                                        | rejects percentages outside 0–100                            | Prefix and batch shares are bounded                                    |
|                                        | rejects unknown task types and quality requirements          | Enums match the six task types and three quality levels from the brief |
|                                        | accepts field origins marking AI-inferred values             | Inferred-value markers used by AI intake review                        |
|                                        | rejects origin markers for fields that are not tracked       | Origin map can't carry arbitrary keys                                  |
|                                        | requires at least one line (WorkloadSchema)                  | Empty workloads are invalid                                            |
| `tests/domain/catalog-schema.test.ts`  | accepts a record with a source URL and checked date          | Every price record must be traceable                                   |
|                                        | rejects prices that are not decimal strings                  | Prices stay exact strings (no float drift, no negatives)               |
|                                        | rejects a record without a valid source URL or checked date  | Source + date are mandatory                                            |
|                                        | requires cache read pricing when caching is marked supported | Cache lever can't run on missing data                                  |

**Total: 11 tests.**
