import Decimal from "decimal.js";
import type { PricingRecord } from "@/lib/domain/catalog";
import { CACHE_HIT_RATE, CACHE_MIN_REQUESTS_PER_MONTH } from "./assumptions";

const MILLION = new Decimal(1_000_000);
const d = (v: string | number) => new Decimal(v);

/** Token profile of one request. */
export interface RequestShape {
  inputTokens: number;
  outputTokens: number;
  /** Tokens of the input that are a repeated prefix. */
  prefixTokens: number;
}

/**
 * Cost of a single request under each pricing mode, in USD.
 * `null` means the mode is not available for this model/workload.
 */
export interface PerRequestCosts {
  standard: Decimal;
  cached: Decimal | null;
  batch: Decimal | null;
  batchCached: Decimal | null;
}

export type CacheSkipReason =
  "no_prefix" | "unsupported" | "prefix_below_minimum" | "volume_too_low";

export function cacheSkipReason(
  model: PricingRecord,
  shape: RequestShape,
  requestsPerMonth: number,
): CacheSkipReason | null {
  if (shape.prefixTokens <= 0) return "no_prefix";
  if (!model.cache.supported) return "unsupported";
  if (model.cache.minPrefixTokens !== null && shape.prefixTokens < model.cache.minPrefixTokens)
    return "prefix_below_minimum";
  if (requestsPerMonth < CACHE_MIN_REQUESTS_PER_MONTH) return "volume_too_low";
  return null;
}

/**
 * Price one request of `shape` on `model` in every mode. `requestsPerMonth` is the
 * traffic this model will actually see (it decides whether a cache stays warm).
 */
export function perRequestCosts(
  model: PricingRecord,
  shape: RequestShape,
  requestsPerMonth: number,
): PerRequestCosts {
  const input = d(shape.inputTokens);
  const output = d(shape.outputTokens);
  const prefix = d(shape.prefixTokens);
  const inRate = d(model.inputUsdPerMTok);
  const outRate = d(model.outputUsdPerMTok);

  const standard = input.mul(inRate).plus(output.mul(outRate)).div(MILLION);

  const cacheOk = cacheSkipReason(model, shape, requestsPerMonth) === null;
  // Cached input = uncached remainder + hits at read price + misses at write price.
  const cachedInput = (scale: Decimal, base: Decimal) => {
    if (!model.cache.supported) throw new Error("unreachable");
    const read = d(model.cache.readUsdPerMTok).mul(scale);
    const write = model.cache.writeUsdPerMTok ? d(model.cache.writeUsdPerMTok).mul(scale) : base;
    const hit = d(CACHE_HIT_RATE);
    return input
      .minus(prefix)
      .mul(base)
      .plus(prefix.mul(hit).mul(read))
      .plus(prefix.mul(d(1).minus(hit)).mul(write));
  };

  const cached = cacheOk ? cachedInput(d(1), inRate).plus(output.mul(outRate)).div(MILLION) : null;

  let batch: Decimal | null = null;
  let batchCached: Decimal | null = null;
  if (model.batch.supported) {
    const bIn = d(model.batch.inputUsdPerMTok);
    const bOut = d(model.batch.outputUsdPerMTok);
    batch = input.mul(bIn).plus(output.mul(bOut)).div(MILLION);
    if (cacheOk && model.batch.stacksWithCache && !inRate.isZero()) {
      // Providers that stack apply the batch discount to cache prices too.
      const scale = bIn.div(inRate);
      batchCached = cachedInput(scale, bIn).plus(output.mul(bOut)).div(MILLION);
    }
  }

  return { standard, cached, batch, batchCached };
}

export const minOf = (...values: (Decimal | null)[]): Decimal =>
  Decimal.min(...values.filter((v): v is Decimal => v !== null));
