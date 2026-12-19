import { z } from "zod";
import { TaskTypeSchema } from "./workload";

/**
 * Pricing and model-tier catalog schemas.
 *
 * Prices are stored as decimal strings (USD per 1M tokens) so that no
 * precision is lost before the cost engine does decimal-safe arithmetic.
 * Every record must carry an official source URL and the date it was checked.
 */

/** Non-negative decimal string, e.g. "0.075" or "15". */
export const UsdPerMTokSchema = z
  .string()
  .regex(/^\d+(\.\d+)?$/, "must be a non-negative decimal string");

/** ISO date, YYYY-MM-DD. */
export const CheckedDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD");

export const SizeClassSchema = z.enum(["flagship", "mid", "small"]);
export type SizeClass = z.infer<typeof SizeClassSchema>;

export const CachePricingSchema = z.discriminatedUnion("supported", [
  z.object({
    supported: z.literal(true),
    /** Price for writing the prefix to cache; null when the provider charges no write premium. */
    writeUsdPerMTok: UsdPerMTokSchema.nullable(),
    readUsdPerMTok: UsdPerMTokSchema,
    /** Shortest prefix the provider will cache, in tokens; null when the docs give none. */
    minPrefixTokens: z.number().int().nonnegative().nullable(),
    /** Official page documenting the cache rules. */
    sourceUrl: z.url(),
    notes: z.string().default(""),
  }),
  z.object({
    supported: z.literal(false),
    sourceUrl: z.url().optional(),
    notes: z.string().default(""),
  }),
]);
export type CachePricing = z.infer<typeof CachePricingSchema>;

export const BatchPricingSchema = z.discriminatedUnion("supported", [
  z.object({
    supported: z.literal(true),
    inputUsdPerMTok: UsdPerMTokSchema,
    outputUsdPerMTok: UsdPerMTokSchema,
    /**
     * Whether cache pricing still applies to batched requests, per provider docs.
     * Undocumented means false: we never claim a stacked discount we can't cite.
     */
    stacksWithCache: z.boolean(),
    /** Official page documenting batch pricing. */
    sourceUrl: z.url(),
    notes: z.string().default(""),
  }),
  z.object({
    supported: z.literal(false),
    sourceUrl: z.url().optional(),
    notes: z.string().default(""),
  }),
]);
export type BatchPricing = z.infer<typeof BatchPricingSchema>;

export const PricingRecordSchema = z.object({
  providerId: z.string().min(1),
  modelId: z.string().min(1),
  displayName: z.string().min(1),
  sizeClass: SizeClassSchema,
  inputUsdPerMTok: UsdPerMTokSchema,
  outputUsdPerMTok: UsdPerMTokSchema,
  cache: CachePricingSchema,
  batch: BatchPricingSchema,
  sourceUrl: z.url(),
  checkedAt: CheckedDateSchema,
  notes: z.string().default(""),
});
export type PricingRecord = z.infer<typeof PricingRecordSchema>;

export const ProviderSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  pricingUrl: z.url(),
  /** e.g. why a size class is missing for this provider. */
  notes: z.string().default(""),
});
export type Provider = z.infer<typeof ProviderSchema>;

export const QUALITY_TIERS = ["frontier", "strong", "basic"] as const;
export const QualityTierSchema = z.enum(QUALITY_TIERS);
export type QualityTier = z.infer<typeof QualityTierSchema>;

export const TierEvidenceSchema = z.object({
  url: z.url(),
  type: z.enum(["benchmark", "leaderboard", "provider_docs"]),
  /** What the source shows, e.g. "SWE-bench Verified 61.2%". */
  detail: z.string().min(1),
});
export type TierEvidence = z.infer<typeof TierEvidenceSchema>;

export const ModelTierRecordSchema = z.object({
  providerId: z.string().min(1),
  modelId: z.string().min(1),
  taskType: TaskTypeSchema,
  tier: QualityTierSchema,
  evidence: z.array(TierEvidenceSchema).min(1),
  checkedAt: CheckedDateSchema,
  /** Where judgment was needed beyond what the evidence says directly. */
  judgmentNote: z.string().default(""),
});
export type ModelTierRecord = z.infer<typeof ModelTierRecordSchema>;

export interface Catalog {
  providers: (Provider & { models: PricingRecord[] })[];
}
