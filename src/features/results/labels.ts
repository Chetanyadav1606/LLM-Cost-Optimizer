import type { Lever } from "@/lib/cost-engine";
import type { QualityTier } from "@/lib/domain/catalog";

export const LEVER_LABELS: Record<Lever, string> = {
  downgrade: "Model choice",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch",
};

export const TIER_LABELS: Record<QualityTier, string> = {
  frontier: "Frontier",
  strong: "Strong",
  basic: "Basic",
};

/** Savings bands that change what the results page offers. */
export const HIGH_SAVINGS_MONTHLY = 1_000;
export const LOW_SAVINGS_MONTHLY = 50;

export const REPO_URL = "https://github.com/Chetanyadav1606/LLM-Cost-Optimizer";
