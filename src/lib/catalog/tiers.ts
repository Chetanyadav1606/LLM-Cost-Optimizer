import "server-only";
import { z } from "zod";
import tierData from "../../../data/model-tiers.json";
import type { TierLookup } from "../cost-engine";
import { ModelTierRecordSchema, type ModelTierRecord } from "../domain/catalog";
import type { Catalog } from "../domain/catalog";
import { catalog } from "./index";

const TierFileSchema = z.object({
  checkedAt: z.string(),
  placements: z.array(ModelTierRecordSchema),
});

/**
 * Parse tier placements and check they only reference models that exist in the
 * pricing catalog, with at most one placement per (model, task).
 */
export function parseTiers(raw: unknown, cat: Catalog): ModelTierRecord[] {
  const { placements } = TierFileSchema.parse(raw);
  const known = new Set(cat.providers.flatMap((p) => p.models.map((m) => `${p.id}/${m.modelId}`)));
  const seen = new Set<string>();
  for (const t of placements) {
    const model = `${t.providerId}/${t.modelId}`;
    if (!known.has(model)) throw new Error(`Tier placement for unknown model: ${model}`);
    const key = `${model}/${t.taskType}`;
    if (seen.has(key)) throw new Error(`Duplicate tier placement: ${key}`);
    seen.add(key);
  }
  return placements;
}

export const tierPlacements = parseTiers(tierData, catalog);

const index = new Map(
  tierPlacements.map((t) => [`${t.providerId}/${t.modelId}/${t.taskType}`, t.tier]),
);

export const tierLookup: TierLookup = (providerId, modelId, task) =>
  index.get(`${providerId}/${modelId}/${task}`) ?? null;
