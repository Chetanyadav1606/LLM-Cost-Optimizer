import type { Catalog, PricingRecord, QualityTier } from "@/lib/domain/catalog";
import type { TaskType, WorkloadLine } from "@/lib/domain/workload";
import type { TierLookup } from "@/lib/cost-engine";

/**
 * Fictional models with round prices so expected costs can be worked out by hand.
 * Prices are USD per 1M tokens.
 */
const base = { sourceUrl: "https://example.com/pricing", checkedAt: "2026-12-19", notes: "" };

export const alphaBig: PricingRecord = {
  ...base,
  providerId: "alpha",
  modelId: "alpha-big",
  displayName: "Alpha Big",
  sizeClass: "flagship",
  inputUsdPerMTok: "10",
  outputUsdPerMTok: "30",
  cache: {
    supported: true,
    writeUsdPerMTok: "12.5",
    readUsdPerMTok: "1",
    minPrefixTokens: 1000,
    sourceUrl: "https://example.com/cache",
    notes: "",
  },
  batch: {
    supported: true,
    inputUsdPerMTok: "5",
    outputUsdPerMTok: "15",
    stacksWithCache: true,
    sourceUrl: "https://example.com/batch",
    notes: "",
  },
};

export const alphaSmall: PricingRecord = {
  ...base,
  providerId: "alpha",
  modelId: "alpha-small",
  displayName: "Alpha Small",
  sizeClass: "small",
  inputUsdPerMTok: "1",
  outputUsdPerMTok: "2",
  cache: {
    supported: true,
    writeUsdPerMTok: null, // no write premium: misses pay the normal input price
    readUsdPerMTok: "0.1",
    minPrefixTokens: 1000,
    sourceUrl: "https://example.com/cache",
    notes: "",
  },
  batch: {
    supported: true,
    inputUsdPerMTok: "0.5",
    outputUsdPerMTok: "1",
    stacksWithCache: true,
    sourceUrl: "https://example.com/batch",
    notes: "",
  },
};

export const betaMid: PricingRecord = {
  ...base,
  providerId: "beta",
  modelId: "beta-mid",
  displayName: "Beta Mid",
  sizeClass: "mid",
  inputUsdPerMTok: "3",
  outputUsdPerMTok: "6",
  cache: { supported: false, notes: "" },
  batch: {
    supported: true,
    inputUsdPerMTok: "1.5",
    outputUsdPerMTok: "3",
    stacksWithCache: false,
    sourceUrl: "https://example.com/batch",
    notes: "",
  },
};

export function catalogOf(...models: PricingRecord[]): Catalog {
  const byProvider = new Map<string, PricingRecord[]>();
  for (const m of models)
    byProvider.set(m.providerId, [...(byProvider.get(m.providerId) ?? []), m]);
  return {
    providers: [...byProvider].map(([id, ms]) => ({
      id,
      name: id,
      pricingUrl: "https://example.com/pricing",
      notes: "",
      models: ms,
    })),
  };
}

export const catalog = catalogOf(alphaBig, alphaSmall, betaMid);

/**
 * chat: Alpha Big frontier, Beta Mid strong, Alpha Small basic.
 * code: Alpha Big frontier, Beta Mid strong, Alpha Small unrated (so nothing to route to).
 */
const TIERS: Partial<Record<TaskType, Record<string, QualityTier>>> = {
  chat: { "alpha-big": "frontier", "beta-mid": "strong", "alpha-small": "basic" },
  code: { "alpha-big": "frontier", "beta-mid": "strong" },
};
export const tiers: TierLookup = (_p, modelId, task) => TIERS[task]?.[modelId] ?? null;

export function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    label: "",
    providerId: "alpha",
    modelId: "alpha-big",
    requestsPerMonth: 100_000,
    inputTokensPerRequest: 4_000,
    outputTokensPerRequest: 0,
    taskType: "code",
    qualityRequirement: "frontier",
    repeatedPrefixPercent: 0,
    batchEligiblePercent: 0,
    ...overrides,
  };
}
