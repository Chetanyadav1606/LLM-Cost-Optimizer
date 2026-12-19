import { describe, expect, it } from "vitest";
import { analyzeWorkload, UnknownModelError, type LineAnalysis } from "@/lib/cost-engine";
import { alphaBig, catalog, catalogOf, line, tiers, alphaSmall, betaMid } from "./fixtures";

const analyzeLine = (overrides: Parameters<typeof line>[0], cat = catalog) =>
  analyzeWorkload({ lines: [line(overrides)] }, cat, tiers).lines[0];

/** Σ lever savings must equal baseline − optimised: the no-double-counting invariant. */
function expectLeversReconcile(l: LineAnalysis) {
  const leverSum = l.levers.downgrade + l.levers.routing + l.levers.caching + l.levers.batch;
  expect(leverSum).toBeCloseTo(l.baselineMonthly - l.optimizedMonthly, 5);
  for (const v of Object.values(l.levers)) expect(v).toBeGreaterThanOrEqual(0);
}

describe("cost engine: baseline", () => {
  it("prices input and output tokens from the per-1M list prices", () => {
    // 1M requests × (1,000 in × $10 + 100 out × $30) / 1M = $13,000
    const l = analyzeLine({
      taskType: "chat",
      requestsPerMonth: 1_000_000,
      inputTokensPerRequest: 1_000,
      outputTokensPerRequest: 100,
    });
    expect(l.baselineMonthly).toBe(13_000);
  });

  it("aggregates several lines and annualises savings", () => {
    const result = analyzeWorkload(
      {
        lines: [
          line({ id: "a" }), // code / frontier on Alpha Big: stays at $4,000
          line({ id: "b", qualityRequirement: "good_enough" }), // moves to Beta Mid: $1,200
        ],
      },
      catalog,
      tiers,
    );
    expect(result.totals.currentMonthly).toBe(8_000);
    expect(result.totals.optimizedMonthly).toBe(5_200);
    expect(result.totals.savingsMonthly).toBe(2_800);
    expect(result.totals.savingsAnnual).toBe(33_600);
    expect(result.totals.levers.downgrade).toBe(2_800);
  });

  it("throws for a model that is not in the catalog", () => {
    expect(() => analyzeLine({ modelId: "retired" })).toThrow(UnknownModelError);
  });
});

describe("cost engine: model choice respects task-specific quality tiers", () => {
  it("keeps a frontier requirement on the only frontier-rated model", () => {
    const l = analyzeLine({ qualityRequirement: "frontier" });
    expect(l.recommended).toBeNull();
    expect(l.levers.downgrade).toBe(0);
  });

  it("'good enough' moves to the cheapest frontier-or-strong model", () => {
    // Beta Mid: 4,000 × $3 / 1M = $0.012 × 100k = $1,200 (Alpha Small is only 'basic')
    const l = analyzeLine({ qualityRequirement: "good_enough" });
    expect(l.recommended?.modelId).toBe("beta-mid");
    expect(l.optimizedMonthly).toBe(1_200);
    expect(l.levers.downgrade).toBe(2_800);
  });

  it("'cheapest that works' may use a basic-tier model, but only one rated for the task", () => {
    expect(
      analyzeLine({ taskType: "chat", qualityRequirement: "cheapest" }).recommended?.modelId,
    ).toBe("alpha-small");
    // Alpha Small has no rating for code, so it is never suggested there.
    expect(
      analyzeLine({ taskType: "code", qualityRequirement: "cheapest" }).recommended?.modelId,
    ).toBe("beta-mid");
  });

  it("warns when the current model is rated below the stated requirement", () => {
    const l = analyzeLine({
      taskType: "chat",
      modelId: "alpha-small",
      qualityRequirement: "frontier",
    });
    expect(l.warnings.join(" ")).toMatch(/below your "Must stay frontier" requirement/);
    expect(l.savingsMonthly).toBe(0); // no savings invented by "upgrading"
  });

  it("lists up to three alternatives with price, tier and a trade-off", () => {
    const l = analyzeLine({ taskType: "chat", qualityRequirement: "cheapest" });
    expect(l.options.map((o) => o.modelId)).toEqual(["alpha-small", "beta-mid"]);
    expect(l.options[0]).toMatchObject({ tier: "basic", listMonthly: 400, sameProvider: true });
    expect(l.options[1].tradeOff).toMatch(/Different provider/);
  });
});

describe("cost engine: prompt caching", () => {
  it("uses the provider's read and write prices on the repeated prefix", () => {
    // Prefix 2,000 of 4,000 tokens. Per request:
    // 2,000 × $10 + 2,000 × 90% × $1 (read) + 2,000 × 10% × $12.50 (write) = $0.0243
    // × 100k = $2,430 vs $4,000 uncached → caching saves $1,570
    const l = analyzeLine({ repeatedPrefixPercent: 50 });
    expect(l.optimizedMonthly).toBe(2_430);
    expect(l.levers.caching).toBe(1_570);
  });

  it("charges the normal input price for cache misses when there is no write premium", () => {
    // Alpha Small: 2,000 × $1 + 2,000 × 0.9 × $0.10 + 2,000 × 0.1 × $1 = $0.00238 × 100k = $238
    const l = analyzeLine({
      taskType: "chat",
      modelId: "alpha-small",
      qualityRequirement: "cheapest",
      repeatedPrefixPercent: 50,
    });
    expect(l.optimizedMonthly).toBe(238);
  });

  it("skips caching below the provider's minimum prefix or at sparse traffic", () => {
    const shortPrefix = analyzeLine({ repeatedPrefixPercent: 20 }); // 800 < 1,000 tokens
    expect(shortPrefix.levers.caching).toBe(0);
    expect(shortPrefix.warnings.join(" ")).toMatch(/minimum cacheable length/);

    const sparse = analyzeLine({ repeatedPrefixPercent: 50, requestsPerMonth: 5_000 });
    expect(sparse.levers.caching).toBe(0);
    expect(sparse.warnings.join(" ")).toMatch(/too sparse/);
  });
});

describe("cost engine: batch pricing", () => {
  it("applies batch rates only to the share of requests that can wait", () => {
    // Uncached: 4,000 × $10 = $0.04/request; batch 4,000 × $5 = $0.02/request.
    // 25% of 100k at batch: 75k × 0.04 + 25k × 0.02 = $3,000 + $500 = $3,500
    const l = analyzeLine({ batchEligiblePercent: 25 });
    expect(l.optimizedMonthly).toBe(3_500);
    expect(l.levers.batch).toBe(500);
    expect(analyzeLine({ batchEligiblePercent: 0 }).levers.batch).toBe(0);
  });

  it("stacks batch with caching only where the provider documents it", () => {
    // Stacking (Alpha Big): batch also halves cache prices.
    // Batched cached request: 2,000 × $5 + 2,000 × 0.9 × $0.50 + 2,000 × 0.1 × $6.25 = $0.01215
    // 50k × 0.0243 + 50k × 0.01215 = $1,215 + $607.50 = $1,822.50
    const stacked = analyzeLine({ repeatedPrefixPercent: 50, batchEligiblePercent: 50 });
    expect(stacked.optimizedMonthly).toBe(1_822.5);

    // Not stacking: a batched request gets the cheaper of cached ($0.0243) or batch ($0.02), not both.
    // 50k × 0.0243 + 50k × 0.02 = $1,215 + $1,000 = $2,215
    const noStack = catalogOf(
      {
        ...alphaBig,
        batch: { ...alphaBig.batch, stacksWithCache: false } as typeof alphaBig.batch,
      },
      alphaSmall,
      betaMid,
    );
    const separate = analyzeLine({ repeatedPrefixPercent: 50, batchEligiblePercent: 50 }, noStack);
    expect(separate.optimizedMonthly).toBe(2_215);
  });
});

describe("cost engine: routing", () => {
  it("partitions requests between the current model and a cheaper same-provider model", () => {
    // Chat on Alpha Big, frontier: 30% of 1M requests go to Alpha Small.
    // 700k × $0.013 + 300k × (1,000 × $1 + 100 × $2)/1M = $9,100 + $360 = $9,460
    const l = analyzeLine({
      taskType: "chat",
      requestsPerMonth: 1_000_000,
      inputTokensPerRequest: 1_000,
      outputTokensPerRequest: 100,
    });
    expect(l.routing).toMatchObject({ share: 0.3, target: { modelId: "alpha-small" } });
    expect(l.optimizedMonthly).toBe(9_460);
    expect(l.levers.routing).toBe(3_540);
    expectLeversReconcile(l);
  });
});

describe("cost engine: levers are never double-counted", () => {
  it("prices caching on the replacement model, not on the model being replaced", () => {
    // Current Alpha Big would save $1,570 from caching, but the line moves to Alpha Small,
    // so caching is worth only $400 − $238 = $162 there.
    const l = analyzeLine({
      taskType: "chat",
      qualityRequirement: "cheapest",
      repeatedPrefixPercent: 50,
    });
    expect(l.recommended?.modelId).toBe("alpha-small");
    expect(l.levers.downgrade).toBe(3_600); // $4,000 → $400
    expect(l.levers.caching).toBe(162);
    expect(l.savingsMonthly).toBe(3_762);
    expectLeversReconcile(l);
  });

  it("gives no caching savings when the replacement model has no caching", () => {
    const l = analyzeLine({ qualityRequirement: "good_enough", repeatedPrefixPercent: 50 });
    expect(l.recommended?.modelId).toBe("beta-mid");
    expect(l.levers.caching).toBe(0);
    expectLeversReconcile(l);
  });

  it("reconciles every lever combination and never optimises below zero", () => {
    for (const taskType of ["chat", "code"] as const) {
      for (const qualityRequirement of ["frontier", "good_enough", "cheapest"] as const) {
        for (const repeatedPrefixPercent of [0, 50, 90]) {
          for (const batchEligiblePercent of [0, 40, 100]) {
            const l = analyzeLine({
              taskType,
              qualityRequirement,
              repeatedPrefixPercent,
              batchEligiblePercent,
            });
            expectLeversReconcile(l);
            expect(l.optimizedMonthly).toBeGreaterThanOrEqual(0);
            expect(l.optimizedMonthly).toBeLessThanOrEqual(l.baselineMonthly);
          }
        }
      }
    }
  });
});

describe("cost engine: Meterline committed capacity", () => {
  it("is a separate flat 20% off the optimised spend, never mixed into the optimised total", () => {
    const result = analyzeWorkload(
      { lines: [line({ qualityRequirement: "good_enough" })] },
      catalog,
      tiers,
    );
    expect(result.totals.optimizedMonthly).toBe(1_200);
    expect(result.committedCapacity).toEqual({
      discountRate: 0.2,
      monthlyWithDiscount: 960,
      extraSavingsMonthly: 240,
      extraSavingsAnnual: 2_880,
    });
  });
});

describe("cost engine: determinism and explanations", () => {
  it("returns identical output for identical input", () => {
    const input = { lines: [line({ repeatedPrefixPercent: 50, batchEligiblePercent: 30 })] };
    expect(analyzeWorkload(input, catalog, tiers)).toEqual(analyzeWorkload(input, catalog, tiers));
  });

  it("explains each line in one sentence and traces every lever in order", () => {
    const l = analyzeLine({ qualityRequirement: "good_enough" });
    expect(l.reason).toMatch(
      /^Beta Mid is rated strong for code generation and cuts this line's cost by 70%/,
    );
    expect(l.trace.map((s) => s.lever)).toEqual([
      "baseline",
      "downgrade",
      "routing",
      "caching",
      "batch",
    ]);
    expect(l.trace.at(-1)?.monthlyAfter).toBe(l.optimizedMonthly);
  });

  it("says so honestly when nothing can be saved", () => {
    const l = analyzeLine({
      taskType: "code",
      modelId: "beta-mid",
      providerId: "beta",
      qualityRequirement: "good_enough",
    });
    expect(l.savingsMonthly).toBe(0);
    expect(l.reason).toMatch(/already the most cost-effective option/);
  });
});
