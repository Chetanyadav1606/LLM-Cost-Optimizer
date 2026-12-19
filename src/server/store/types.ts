import type { WorkloadAnalysis } from "@/lib/cost-engine";
import type { WorkloadLine } from "@/lib/domain/workload";

/** Fixed-window counter. Returns the count after this hit. */
export interface RateLimitStore {
  hit(key: string, windowStart: number, windowMs: number): Promise<number>;
}

/**
 * Daily LLM spend ledger. `reserve` must be atomic: two concurrent calls can
 * never both succeed if together they would exceed the cap.
 */
export interface BudgetStore {
  reserve(day: string, amountUsd: number, capUsd: number): Promise<boolean>;
  /** Replace a reservation with the actual cost once it is known. */
  settle(day: string, reservedUsd: number, actualUsd: number): Promise<void>;
  spent(day: string): Promise<number>;
}

export interface StoredReport {
  slug: string;
  createdAt: string;
  workload: WorkloadLine[];
  analysis: WorkloadAnalysis;
}

export interface ReportStore {
  create(report: StoredReport): Promise<void>;
  get(slug: string): Promise<StoredReport | null>;
}

export type LeadKind = "report" | "price_alert";

export interface LeadRecord {
  id: string;
  reportSlug: string;
  kind: LeadKind;
  email: string;
  company: string | null;
  role: string | null;
  spendBand: string | null;
  ipHash: string;
  createdAt: string;
}

export interface LeadStore {
  create(lead: LeadRecord): Promise<void>;
  setEmailStatus(id: string, status: "sent" | "failed" | "skipped"): Promise<void>;
}

export interface Stores {
  /** True when backed by a shared database; false for the per-process memory fallback. */
  durable: boolean;
  rateLimits: RateLimitStore;
  budget: BudgetStore;
  reports: ReportStore;
  leads: LeadStore;
}
