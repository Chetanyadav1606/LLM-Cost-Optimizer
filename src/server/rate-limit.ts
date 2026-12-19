import type { RateLimitStore } from "./store/types";

export interface RateRule {
  name: string;
  limit: number;
  windowMs: number;
}

export const RATE_RULES = {
  intakeMinute: { name: "intake:m", limit: 5, windowMs: 60_000 },
  intakeDay: { name: "intake:d", limit: 40, windowMs: 86_400_000 },
  reports: { name: "reports:h", limit: 30, windowMs: 3_600_000 },
  leads: { name: "leads:h", limit: 5, windowMs: 3_600_000 },
} satisfies Record<string, RateRule>;

/** Checks every rule; returns the seconds to wait if any is exceeded, else null. */
export async function checkRateLimits(
  store: RateLimitStore,
  subject: string,
  rules: RateRule[],
  now: number,
): Promise<number | null> {
  for (const rule of rules) {
    const windowStart = Math.floor(now / rule.windowMs) * rule.windowMs;
    const count = await store.hit(`${rule.name}:${subject}`, windowStart, rule.windowMs);
    if (count > rule.limit) return Math.ceil((windowStart + rule.windowMs - now) / 1000);
  }
  return null;
}
