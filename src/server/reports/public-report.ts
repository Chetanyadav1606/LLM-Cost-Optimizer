import type { WorkloadAnalysis } from "@/lib/cost-engine";
import type { LineInputs } from "@/features/results/results-view";
import type { StoredReport } from "../store/types";

/** What anyone with the link may see. Built field by field: nothing is copied wholesale. */
export interface PublicReport {
  slug: string;
  createdAt: string;
  analysis: WorkloadAnalysis;
  inputs: Record<string, LineInputs>;
}

export const SLUG_PATTERN = /^[A-Za-z0-9_-]{16}$/;

/**
 * Allowlist mapping from the stored record to the public DTO. Internal line ids
 * are replaced with positional ids; lead data is never part of a report record
 * and is not read here.
 */
export function toPublicReport(stored: StoredReport): PublicReport {
  const idMap = new Map(stored.analysis.lines.map((l, i) => [l.lineId, `w${i + 1}`]));
  const a = stored.analysis;
  const ref = (m: {
    providerId: string;
    modelId: string;
    displayName: string;
    tier: WorkloadAnalysis["lines"][number]["current"]["tier"];
  }) => ({
    providerId: m.providerId,
    modelId: m.modelId,
    displayName: m.displayName,
    tier: m.tier,
  });

  const analysis: WorkloadAnalysis = {
    currency: "USD",
    lines: a.lines.map((l) => ({
      lineId: idMap.get(l.lineId)!,
      label: l.label,
      taskType: l.taskType,
      qualityRequirement: l.qualityRequirement,
      requestsPerMonth: l.requestsPerMonth,
      current: ref(l.current),
      recommended: l.recommended ? ref(l.recommended) : null,
      routing: l.routing ? { target: ref(l.routing.target), share: l.routing.share } : null,
      baselineMonthly: l.baselineMonthly,
      optimizedMonthly: l.optimizedMonthly,
      savingsMonthly: l.savingsMonthly,
      levers: { ...l.levers },
      options: l.options.map((o) => ({
        ...ref(o),
        listMonthly: o.listMonthly,
        optimizedMonthly: o.optimizedMonthly,
        sameProvider: o.sameProvider,
        tradeOff: o.tradeOff,
      })),
      reason: l.reason,
      trace: l.trace.map((t) => ({
        lever: t.lever,
        label: t.label,
        monthlyAfter: t.monthlyAfter,
        savings: t.savings,
        note: t.note,
      })),
      warnings: [...l.warnings],
    })),
    totals: { ...a.totals, levers: { ...a.totals.levers } },
    committedCapacity: { ...a.committedCapacity },
    assumptions: a.assumptions.map((x) => ({ id: x.id, text: x.text })),
    pricesCheckedAt: [...a.pricesCheckedAt],
  };

  const inputs: Record<string, LineInputs> = {};
  for (const w of stored.workload) {
    const id = idMap.get(w.id);
    if (!id) continue;
    inputs[id] = {
      inputTokensPerRequest: w.inputTokensPerRequest,
      outputTokensPerRequest: w.outputTokensPerRequest,
      repeatedPrefixPercent: w.repeatedPrefixPercent,
      batchEligiblePercent: w.batchEligiblePercent,
    };
  }
  return { slug: stored.slug, createdAt: stored.createdAt, analysis, inputs };
}
