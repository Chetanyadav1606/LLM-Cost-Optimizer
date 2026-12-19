import type { WorkloadAnalysis } from "@/lib/cost-engine";
import { TASK_TYPE_LABELS } from "@/lib/domain/workload";
import { formatPercent, formatUsd } from "@/lib/format";

/**
 * Compact results: headline numbers and one line per workload.
 * The full results page (comparison table, lever chart, sharing) builds on this.
 */
export function ResultsSummary({ analysis }: { analysis: WorkloadAnalysis }) {
  const { totals } = analysis;
  const share = totals.currentMonthly > 0 ? totals.savingsMonthly / totals.currentMonthly : 0;

  const headline = [
    { label: "Current monthly spend", value: formatUsd(totals.currentMonthly) },
    { label: "Optimised monthly spend", value: formatUsd(totals.optimizedMonthly) },
    { label: "Annual savings", value: formatUsd(totals.savingsAnnual), accent: true },
  ];

  return (
    <section aria-labelledby="results-heading" className="flex flex-col gap-6">
      <h2 id="results-heading" className="text-2xl font-semibold tracking-tight">
        Your estimate
      </h2>
      <dl className="grid gap-4 sm:grid-cols-3">
        {headline.map((h) => (
          <div
            key={h.label}
            className={
              h.accent
                ? "rounded-2xl border border-accent/30 bg-accent-soft p-5"
                : "rounded-2xl border border-line bg-surface p-5"
            }
          >
            <dt className="text-sm text-ink-muted">{h.label}</dt>
            <dd
              className={`mt-1 text-3xl font-semibold tracking-tight tabular-nums ${h.accent ? "text-accent-strong" : ""}`}
            >
              {h.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-ink-muted">
        {totals.savingsMonthly > 0
          ? `That's ${formatUsd(totals.savingsMonthly)} a month (${formatPercent(share)} of your current spend).`
          : "We didn't find savings for this setup: it already looks cost-efficient."}
      </p>

      <ul className="flex flex-col gap-3">
        {analysis.lines.map((line, i) => (
          <li key={line.lineId} className="rounded-xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold">
                {line.label || `Workload ${i + 1}`}
                <span className="ml-2 text-sm font-normal text-ink-subtle">
                  {TASK_TYPE_LABELS[line.taskType]} · {line.current.displayName}
                </span>
              </h3>
              <p className="text-sm tabular-nums">
                {formatUsd(line.baselineMonthly)} →{" "}
                <strong>{formatUsd(line.optimizedMonthly)}</strong>
                /mo
              </p>
            </div>
            <p className="mt-2 text-sm text-ink-muted">{line.reason}</p>
            {line.warnings.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-xs text-warn">
                {line.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>

      <p className="text-xs text-ink-subtle">
        Meterline&apos;s committed-capacity pricing (an assumed flat{" "}
        {formatPercent(analysis.committedCapacity.discountRate)} off list) would save a further{" "}
        {formatUsd(analysis.committedCapacity.extraSavingsMonthly)} a month. This is shown
        separately and not included above. Prices checked {analysis.pricesCheckedAt.join(", ")}.
      </p>
    </section>
  );
}
