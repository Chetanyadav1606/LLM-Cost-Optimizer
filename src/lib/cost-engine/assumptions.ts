import type { TaskType } from "@/lib/domain/workload";

/**
 * Every modelling assumption the engine makes, in one place, with its reason.
 * These are shown to users on the results page and documented in ARCHITECTURE.md.
 */

/** Share of requests a router can send to a small model, per task type. */
export const ROUTING_EASY_SHARE: Record<TaskType, number> = {
  chat: 0.3,
  classification: 0.3,
  summarization: 0.3,
  rag: 0.3,
  code: 0.2,
  agentic: 0.2,
};

export const ROUTING_RATIONALE =
  "We assume a router can send 30% of requests (20% for code and agentic work) to a small model. " +
  "This is a deliberately conservative judgment, not a measurement: real traffic usually contains many " +
  "short, simple requests, but code and multi-step agent tasks fail expensively when a weak model gets " +
  "one wrong, so we route fewer of them. Easy requests are assumed to have the same token profile as " +
  "the rest, which understates the saving if they are in fact shorter.";

/** Share of cache-eligible requests that hit a warm cache; the rest pay the write price. */
export const CACHE_HIT_RATE = 0.9;

/**
 * Below this volume (one request every 5 minutes on average, the shortest default
 * cache lifetime among the providers we price) a cache would mostly be cold, so
 * we don't count caching savings.
 */
export const CACHE_MIN_REQUESTS_PER_MONTH = 8_640;

export const CACHING_RATIONALE =
  `We assume ${CACHE_HIT_RATE * 100}% of requests with a repeated prefix read it from a warm cache and ` +
  `${Math.round((1 - CACHE_HIT_RATE) * 100)}% pay the cache-write price (or the normal input price where ` +
  "the provider charges no write premium). Caching is only counted when the prefix is at least the " +
  "provider's minimum cacheable length and traffic averages at least one request every 5 minutes.";

export const BATCH_RATIONALE =
  "Requests that can wait up to 24 hours are priced at the provider's batch rate. Where the provider " +
  "documents that cache discounts also apply to batched requests, both are combined; otherwise each " +
  "batched request gets whichever of the two is cheaper, never both.";

/** Meterline's committed-capacity discount, given by the assignment brief. */
export const COMMITTED_CAPACITY_DISCOUNT = 0.2;

export const COMMITTED_RATIONALE =
  "Meterline's committed-capacity price is assumed to be a flat 20% off list price, applied to the " +
  "optimised spend. It is shown separately and never included in the optimised total.";

export const MODEL_CHOICE_RATIONALE =
  "A model is only suggested if its quality tier for your task type meets your requirement " +
  "(see MODEL_TIERS.md). Among those, we pick the one with the lowest list-price cost for your exact " +
  "token mix. Tiers are evidence-based groupings, not a guarantee of identical output: test before switching.";

export const LEVER_ORDER_RATIONALE =
  "Levers are applied in order: model choice, routing, caching, batch. Model choice comes first " +
  "because it decides which price sheet every later lever uses: caching savings on a model you are " +
  "about to replace are not real savings. Each lever is measured on what the previous one left, so " +
  "the per-lever savings add up exactly to the total.";
