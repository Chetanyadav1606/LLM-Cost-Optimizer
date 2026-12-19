import type { LeadRecord, Stores, StoredReport } from "./types";

/**
 * In-process stores for local development and tests. Each operation runs
 * synchronously inside one JS task, so `reserve` is atomic within a process.
 * Not shared between serverless instances, so production requires Postgres.
 */
export function createMemoryStores(): Stores & {
  _leads: Map<string, LeadRecord & { emailStatus?: string }>;
} {
  const counters = new Map<string, number>();
  const budget = new Map<string, number>();
  const reports = new Map<string, StoredReport>();
  const leads = new Map<string, LeadRecord & { emailStatus?: string }>();
  const round = (n: number) => Math.round(n * 1e8) / 1e8;

  return {
    durable: false,
    _leads: leads,
    rateLimits: {
      async hit(key, windowStart) {
        const k = `${key}@${windowStart}`;
        const next = (counters.get(k) ?? 0) + 1;
        counters.set(k, next);
        return next;
      },
    },
    budget: {
      async reserve(day, amount, cap) {
        const current = budget.get(day) ?? 0;
        if (current + amount > cap) return false;
        budget.set(day, round(current + amount));
        return true;
      },
      async settle(day, reserved, actual) {
        budget.set(day, round(Math.max(0, (budget.get(day) ?? 0) - reserved + actual)));
      },
      async spent(day) {
        return budget.get(day) ?? 0;
      },
    },
    reports: {
      async create(report) {
        if (reports.has(report.slug)) throw new Error("Duplicate report slug");
        reports.set(report.slug, structuredClone(report));
      },
      async get(slug) {
        const r = reports.get(slug);
        return r ? structuredClone(r) : null;
      },
    },
    leads: {
      async create(lead) {
        leads.set(lead.id, { ...lead });
      },
      async setEmailStatus(id, status) {
        const l = leads.get(id);
        if (l) l.emailStatus = status;
      },
    },
  };
}
