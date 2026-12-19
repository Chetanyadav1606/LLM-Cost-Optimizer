import Decimal from "decimal.js";
import type { Catalog, PricingRecord, QualityTier } from "@/lib/domain/catalog";
import {
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
  type QualityRequirement,
  type TaskType,
  type Workload,
  type WorkloadLine,
} from "@/lib/domain/workload";
import {
  BATCH_RATIONALE,
  CACHING_RATIONALE,
  COMMITTED_CAPACITY_DISCOUNT,
  COMMITTED_RATIONALE,
  LEVER_ORDER_RATIONALE,
  MODEL_CHOICE_RATIONALE,
  ROUTING_EASY_SHARE,
  ROUTING_RATIONALE,
} from "./assumptions";
import { cacheSkipReason, minOf, perRequestCosts, type RequestShape } from "./pricing";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export const LEVERS = ["downgrade", "routing", "caching", "batch"] as const;
export type Lever = (typeof LEVERS)[number];

/** Look up a model's evidence-based quality tier for a task; null if unrated. */
export type TierLookup = (
  providerId: string,
  modelId: string,
  task: TaskType,
) => QualityTier | null;

export interface ModelRef {
  providerId: string;
  modelId: string;
  displayName: string;
  tier: QualityTier | null;
}

export interface ModelOption extends ModelRef {
  /** Monthly cost at list price for this line's traffic. */
  listMonthly: number;
  /** Monthly cost after caching and batch on this model alone (no routing). */
  optimizedMonthly: number;
  sameProvider: boolean;
  tradeOff: string;
}

export interface TraceStep {
  lever: Lever | "baseline";
  label: string;
  monthlyAfter: number;
  savings: number;
  note: string;
}

export interface LineAnalysis {
  lineId: string;
  label: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  requestsPerMonth: number;
  current: ModelRef;
  /** Model the line should move to; null when the current model stays. */
  recommended: ModelRef | null;
  routing: { target: ModelRef; share: number } | null;
  baselineMonthly: number;
  optimizedMonthly: number;
  savingsMonthly: number;
  levers: Record<Lever, number>;
  options: ModelOption[];
  reason: string;
  trace: TraceStep[];
  warnings: string[];
}

export interface WorkloadAnalysis {
  currency: "USD";
  lines: LineAnalysis[];
  totals: {
    currentMonthly: number;
    optimizedMonthly: number;
    savingsMonthly: number;
    savingsAnnual: number;
    levers: Record<Lever, number>;
  };
  committedCapacity: {
    discountRate: number;
    monthlyWithDiscount: number;
    extraSavingsMonthly: number;
    extraSavingsAnnual: number;
  };
  assumptions: { id: string; text: string }[];
  pricesCheckedAt: string[];
}

export class UnknownModelError extends Error {
  constructor(providerId: string, modelId: string) {
    super(`Model not in catalog: ${providerId}/${modelId}`);
    this.name = "UnknownModelError";
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const ELIGIBLE_TIERS: Record<QualityRequirement, QualityTier[]> = {
  frontier: ["frontier"],
  good_enough: ["frontier", "strong"],
  cheapest: ["frontier", "strong", "basic"],
};
const TIER_RANK: Record<QualityTier, number> = { frontier: 3, strong: 2, basic: 1 };
const TIER_LABEL: Record<QualityTier, string> = {
  frontier: "frontier",
  strong: "strong",
  basic: "basic",
};

/** Money leaves the engine rounded to a millionth of a dollar; display rounds further. */
const out = (v: Decimal) => v.toDecimalPlaces(6).toNumber();
const zeroLevers = (): Record<Lever, Decimal> => ({
  downgrade: new Decimal(0),
  routing: new Decimal(0),
  caching: new Decimal(0),
  batch: new Decimal(0),
});
const pct = (v: number) => `${Math.round(v * 100)}%`;
const usd = (v: Decimal) =>
  v.gte(100) ? `$${v.toDecimalPlaces(0).toNumber().toLocaleString("en-US")}` : `$${v.toFixed(2)}`;

interface CatalogEntry {
  model: PricingRecord;
  providerName: string;
}

function indexCatalog(catalog: Catalog) {
  const all: CatalogEntry[] = catalog.providers.flatMap((p) =>
    p.models.map((model) => ({ model, providerName: p.name })),
  );
  const find = (providerId: string, modelId: string) =>
    all.find((e) => e.model.providerId === providerId && e.model.modelId === modelId);
  return { all, find };
}

function ref(model: PricingRecord, tiers: TierLookup, task: TaskType): ModelRef {
  return {
    providerId: model.providerId,
    modelId: model.modelId,
    displayName: model.displayName,
    tier: tiers(model.providerId, model.modelId, task),
  };
}

/** Monthly cost of a partition of traffic after caching (+ batch on the eligible share). */
function partitionCosts(
  model: PricingRecord,
  shape: RequestShape,
  requests: Decimal,
  batchShare: Decimal,
) {
  const c = perRequestCosts(model, shape, requests.toNumber());
  const bestStandard = minOf(c.standard, c.cached);
  const bestAny = minOf(c.standard, c.cached, c.batch, c.batchCached);
  const batched = requests.mul(batchShare);
  return {
    list: requests.mul(c.standard),
    afterCache: requests.mul(bestStandard),
    afterBatch: requests.minus(batched).mul(bestStandard).plus(batched.mul(bestAny)),
  };
}

function tradeOff(
  option: ModelRef,
  current: ModelRef,
  sameProvider: boolean,
  model: PricingRecord,
): string {
  const parts: string[] = [];
  parts.push(
    sameProvider
      ? "Same provider and API, so switching is mostly a model-name change."
      : "Different provider: new API, SDK and prompt re-testing needed.",
  );
  if (option.tier && current.tier && TIER_RANK[option.tier] < TIER_RANK[current.tier])
    parts.push("Lower quality tier than your current model for this task.");
  else if (option.tier && current.tier && TIER_RANK[option.tier] > TIER_RANK[current.tier])
    parts.push("Higher quality tier than your current model for this task.");
  if (/preview/i.test(model.displayName)) parts.push("Preview model: may change or be withdrawn.");
  if (!model.cache.supported) parts.push("No prompt caching.");
  if (!model.batch.supported) parts.push("No batch discount.");
  return parts.join(" ");
}

// ---------------------------------------------------------------------------
// Per-line pipeline
// ---------------------------------------------------------------------------

function analyzeLine(line: WorkloadLine, catalog: Catalog, tiers: TierLookup): LineAnalysis {
  const { all, find } = indexCatalog(catalog);
  const currentEntry = find(line.providerId, line.modelId);
  if (!currentEntry) throw new UnknownModelError(line.providerId, line.modelId);
  const task = line.taskType;
  const current = ref(currentEntry.model, tiers, task);
  const warnings: string[] = [];

  const shape: RequestShape = {
    inputTokens: line.inputTokensPerRequest,
    outputTokens: line.outputTokensPerRequest,
    prefixTokens: Math.floor((line.inputTokensPerRequest * line.repeatedPrefixPercent) / 100),
  };
  const requests = new Decimal(line.requestsPerMonth);
  const batchShare = new Decimal(line.batchEligiblePercent).div(100);
  const listPerRequest = (m: PricingRecord) =>
    perRequestCosts(m, shape, line.requestsPerMonth).standard;

  // --- Step 0: baseline -----------------------------------------------------
  const baseline = requests.mul(listPerRequest(currentEntry.model));

  // --- Step 1: model choice (downgrade) ---------------------------------------
  const eligible = ELIGIBLE_TIERS[line.qualityRequirement];
  const candidates = all
    .filter((e) => {
      const tier = tiers(e.model.providerId, e.model.modelId, task);
      return tier !== null && eligible.includes(tier);
    })
    .map((e) => ({ ...e, perRequest: listPerRequest(e.model) }))
    .sort(
      (a, b) =>
        a.perRequest.comparedTo(b.perRequest) ||
        a.model.displayName.localeCompare(b.model.displayName),
    );

  if (current.tier === null) {
    warnings.push(
      `We have no quality rating for ${current.displayName} on ${TASK_TYPE_LABELS[task].toLowerCase()} tasks, so alternatives are compared on price only.`,
    );
  } else if (!eligible.includes(current.tier)) {
    warnings.push(
      `${current.displayName} is rated "${TIER_LABEL[current.tier]}" for this task, below your "${QUALITY_REQUIREMENT_LABELS[line.qualityRequirement]}" requirement.`,
    );
  }

  const cheapest = candidates[0];
  const switchTo =
    cheapest &&
    cheapest.model !== currentEntry.model &&
    cheapest.perRequest.lt(listPerRequest(currentEntry.model))
      ? cheapest.model
      : null;
  const primary = switchTo ?? currentEntry.model;
  const afterModelChoice = requests.mul(listPerRequest(primary));

  // --- Step 2: routing ---------------------------------------------------------
  // Easy requests go to the cheapest rated model from the same provider as the primary.
  const routeTarget = all
    .filter(
      (e) =>
        e.model.providerId === primary.providerId &&
        e.model !== primary &&
        tiers(e.model.providerId, e.model.modelId, task) !== null,
    )
    .map((e) => ({ model: e.model, perRequest: listPerRequest(e.model) }))
    .filter((e) => e.perRequest.lt(listPerRequest(primary)))
    .sort((a, b) => a.perRequest.comparedTo(b.perRequest))[0];

  const routedShare = routeTarget ? new Decimal(ROUTING_EASY_SHARE[task]) : new Decimal(0);
  const partitions: { model: PricingRecord; requests: Decimal }[] = [
    { model: primary, requests: requests.mul(new Decimal(1).minus(routedShare)) },
  ];
  if (routeTarget)
    partitions.push({ model: routeTarget.model, requests: requests.mul(routedShare) });

  // --- Steps 2–4: cost each partition through routing, caching and batch ----------
  const totals = partitions
    .map((p) => partitionCosts(p.model, shape, p.requests, batchShare))
    .reduce(
      (acc, c) => ({
        list: acc.list.plus(c.list),
        afterCache: acc.afterCache.plus(c.afterCache),
        afterBatch: acc.afterBatch.plus(c.afterBatch),
      }),
      { list: new Decimal(0), afterCache: new Decimal(0), afterBatch: new Decimal(0) },
    );
  const afterRouting = totals.list;
  const afterCaching = totals.afterCache;
  const optimized = totals.afterBatch;

  const levers = zeroLevers();
  levers.downgrade = baseline.minus(afterModelChoice);
  levers.routing = afterModelChoice.minus(afterRouting);
  levers.caching = afterRouting.minus(afterCaching);
  levers.batch = afterCaching.minus(optimized);

  // --- Explanations ------------------------------------------------------------
  const cacheReason = cacheSkipReason(primary, shape, partitions[0].requests.toNumber());
  const cacheNote = {
    no_prefix: "No repeated prefix entered, so caching doesn't apply.",
    unsupported: `${primary.displayName} has no published prompt-caching price, so caching isn't counted.`,
    prefix_below_minimum: `The repeated prefix (${shape.prefixTokens} tokens) is shorter than ${primary.displayName}'s minimum cacheable length.`,
    volume_too_low:
      "Traffic averages less than one request every 5 minutes, too sparse to keep a cache warm.",
  } as const;
  if (cacheReason && cacheReason !== "no_prefix") warnings.push(cacheNote[cacheReason]);
  if (line.batchEligiblePercent > 0 && !primary.batch.supported)
    warnings.push(
      `${primary.displayName} has no batch pricing, so the batch share isn't discounted.`,
    );

  const primaryRef = ref(primary, tiers, task);
  const routing = routeTarget
    ? { target: ref(routeTarget.model, tiers, task), share: routedShare.toNumber() }
    : null;

  const trace: TraceStep[] = [
    {
      lever: "baseline",
      label: "Current spend at list price",
      monthlyAfter: out(baseline),
      savings: 0,
      note: `${current.displayName}, ${line.requestsPerMonth.toLocaleString("en-US")} requests/month.`,
    },
    {
      lever: "downgrade",
      label: "Model choice",
      monthlyAfter: out(afterModelChoice),
      savings: out(levers.downgrade),
      note: switchTo
        ? `Switch to ${switchTo.displayName} (${TIER_LABEL[primaryRef.tier!]} tier for this task).`
        : "No cheaper model meets your quality requirement for this task.",
    },
    {
      lever: "routing",
      label: "Routing",
      monthlyAfter: out(afterRouting),
      savings: out(levers.routing),
      note: routing
        ? `${pct(routing.share)} of requests to ${routing.target.displayName}, the rest stay on ${primary.displayName}.`
        : `No cheaper rated model from the same provider as ${primary.displayName} to route to.`,
    },
    {
      lever: "caching",
      label: "Prompt caching",
      monthlyAfter: out(afterCaching),
      savings: out(levers.caching),
      note: cacheReason
        ? cacheNote[cacheReason]
        : `${shape.prefixTokens} repeated tokens per request cached.`,
    },
    {
      lever: "batch",
      label: "Batch pricing",
      monthlyAfter: out(optimized),
      savings: out(levers.batch),
      note:
        line.batchEligiblePercent === 0
          ? "No requests marked as able to wait 24 hours."
          : `${line.batchEligiblePercent}% of requests at batch rates where available.`,
    },
  ];

  // --- Top-3 alternatives -----------------------------------------------------------
  const options: ModelOption[] = candidates
    .filter((c) => c.model !== currentEntry.model)
    .slice(0, 3)
    .map((c) => {
      const r = ref(c.model, tiers, task);
      const costs = partitionCosts(c.model, shape, requests, batchShare);
      const sameProvider = c.model.providerId === currentEntry.model.providerId;
      return {
        ...r,
        listMonthly: out(costs.list),
        optimizedMonthly: out(costs.afterBatch),
        sameProvider,
        tradeOff: tradeOff(r, current, sameProvider, c.model),
      };
    });

  const savings = baseline.minus(optimized);
  return {
    lineId: line.id,
    label: line.label,
    taskType: task,
    qualityRequirement: line.qualityRequirement,
    requestsPerMonth: line.requestsPerMonth,
    current,
    recommended: switchTo ? primaryRef : null,
    routing,
    baselineMonthly: out(baseline),
    optimizedMonthly: out(optimized),
    savingsMonthly: out(savings),
    levers: {
      downgrade: out(levers.downgrade),
      routing: out(levers.routing),
      caching: out(levers.caching),
      batch: out(levers.batch),
    },
    options,
    reason: buildReason({
      current,
      switchTo: switchTo ? primaryRef : null,
      routing,
      levers,
      baseline,
      savings,
      task,
    }),
    trace,
    warnings,
  };
}

function buildReason(args: {
  current: ModelRef;
  switchTo: ModelRef | null;
  routing: { target: ModelRef; share: number } | null;
  levers: Record<Lever, Decimal>;
  baseline: Decimal;
  savings: Decimal;
  task: TaskType;
}): string {
  const { current, switchTo, routing, levers, baseline, savings, task } = args;
  const taskLabel = TASK_TYPE_LABELS[task].toLowerCase();
  if (savings.lte(0) || baseline.isZero()) {
    return `${current.displayName} is already the most cost-effective option we found for this ${taskLabel} workload at your quality requirement.`;
  }
  const share = pct(savings.div(baseline).toNumber());
  const biggest = (Object.entries(levers) as [Lever, Decimal][]).sort((a, b) =>
    b[1].comparedTo(a[1]),
  )[0][0];
  switch (biggest) {
    case "downgrade":
      return `${switchTo!.displayName} is rated ${switchTo!.tier} for ${taskLabel} and cuts this line's cost by ${share} (${usd(savings)}/month), mostly from its lower per-token price.`;
    case "routing":
      return `Routing about ${pct(routing!.share)} of simpler requests to ${routing!.target.displayName} cuts this line's cost by ${share} (${usd(savings)}/month).`;
    case "caching":
      return `Caching the repeated prompt prefix cuts this line's cost by ${share} (${usd(savings)}/month).`;
    case "batch":
      return `Sending the requests that can wait through the batch API cuts this line's cost by ${share} (${usd(savings)}/month).`;
  }
}

// ---------------------------------------------------------------------------
// Whole workload
// ---------------------------------------------------------------------------

export function analyzeWorkload(
  workload: Workload,
  catalog: Catalog,
  tiers: TierLookup,
): WorkloadAnalysis {
  const lines = workload.lines.map((l) => analyzeLine(l, catalog, tiers));
  const sum = (pick: (l: LineAnalysis) => number) =>
    lines.reduce((acc, l) => acc.plus(pick(l)), new Decimal(0));

  const current = sum((l) => l.baselineMonthly);
  const optimized = sum((l) => l.optimizedMonthly);
  const savings = current.minus(optimized);
  const leverTotals = Object.fromEntries(
    LEVERS.map((k) => [k, out(sum((l) => l.levers[k]))]),
  ) as Record<Lever, number>;
  const discount = new Decimal(COMMITTED_CAPACITY_DISCOUNT);
  const extra = optimized.mul(discount);

  const checked = new Set<string>();
  for (const l of workload.lines) {
    const entry = indexCatalog(catalog).find(l.providerId, l.modelId);
    if (entry) checked.add(entry.model.checkedAt);
  }

  return {
    currency: "USD",
    lines,
    totals: {
      currentMonthly: out(current),
      optimizedMonthly: out(optimized),
      savingsMonthly: out(savings),
      savingsAnnual: out(savings.mul(12)),
      levers: leverTotals,
    },
    committedCapacity: {
      discountRate: COMMITTED_CAPACITY_DISCOUNT,
      monthlyWithDiscount: out(optimized.minus(extra)),
      extraSavingsMonthly: out(extra),
      extraSavingsAnnual: out(extra.mul(12)),
    },
    assumptions: [
      { id: "lever-order", text: LEVER_ORDER_RATIONALE },
      { id: "model-choice", text: MODEL_CHOICE_RATIONALE },
      { id: "routing", text: ROUTING_RATIONALE },
      { id: "caching", text: CACHING_RATIONALE },
      { id: "batch", text: BATCH_RATIONALE },
      { id: "committed", text: COMMITTED_RATIONALE },
    ],
    pricesCheckedAt: [...checked].sort(),
  };
}
