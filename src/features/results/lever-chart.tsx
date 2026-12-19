import { LEVERS, type Lever } from "@/lib/cost-engine";
import { formatPercent, formatUsd } from "@/lib/format";
import { LEVER_LABELS } from "./labels";

/**
 * One series (monthly savings per lever) in the fixed lever order, so a single
 * accent colour, direct value labels and no legend. A table with the same
 * numbers follows for screen readers and for copying.
 */
export function LeverChart({ levers, total }: { levers: Record<Lever, number>; total: number }) {
  const max = Math.max(...LEVERS.map((l) => levers[l]), 0);

  return (
    <figure className="flex flex-col gap-4">
      <figcaption className="text-sm text-ink-muted">
        Monthly savings by lever, applied in this order. Each bar is measured on what the previous
        lever left, so the bars add up to the total.
      </figcaption>
      <ol aria-hidden="true" className="flex flex-col gap-3">
        {LEVERS.map((lever, i) => {
          const value = levers[lever];
          const width = max > 0 ? Math.max((value / max) * 100, value > 0 ? 1.5 : 0) : 0;
          return (
            <li
              key={lever}
              className="grid grid-cols-[8.5rem_1fr] items-center gap-3 sm:grid-cols-[10rem_1fr]"
            >
              <span className="text-sm text-ink">
                <span className="mr-1.5 text-ink-subtle tabular-nums">{i + 1}.</span>
                {LEVER_LABELS[lever]}
              </span>
              <span className="group relative flex h-7 items-center gap-2">
                <span
                  className="h-4 rounded-r bg-accent transition-opacity group-hover:opacity-80"
                  style={{ width: `${width}%` }}
                  title={`${LEVER_LABELS[lever]}: ${formatUsd(value)}/month`}
                />
                <span className="shrink-0 text-sm text-ink tabular-nums">
                  {value > 0 ? formatUsd(value) : <span className="text-ink-subtle">$0</span>}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <table className="sr-only">
        <caption>Monthly savings by lever</caption>
        <thead>
          <tr>
            <th scope="col">Lever</th>
            <th scope="col">Monthly savings</th>
            <th scope="col">Share of total</th>
          </tr>
        </thead>
        <tbody>
          {LEVERS.map((lever) => (
            <tr key={lever}>
              <th scope="row">{LEVER_LABELS[lever]}</th>
              <td>{formatUsd(levers[lever])}</td>
              <td>{total > 0 ? formatPercent(levers[lever] / total) : "0%"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
