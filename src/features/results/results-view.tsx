import Link from "next/link";
import type { ReactNode } from "react";
import type { LineAnalysis, WorkloadAnalysis } from "@/lib/cost-engine";
import { QUALITY_REQUIREMENT_LABELS, TASK_TYPE_LABELS } from "@/lib/domain/workload";
import { formatPercent, formatUsd } from "@/lib/format";
import { formatInteger } from "@/lib/parse-quantity";
import { HIGH_SAVINGS_MONTHLY, LOW_SAVINGS_MONTHLY, REPO_URL, TIER_LABELS } from "./labels";
import { LeverChart } from "./lever-chart";

/** Token profile per line, shown so a report can be checked against its inputs. */
export interface LineInputs {
  inputTokensPerRequest: number;
  outputTokensPerRequest: number;
  repeatedPrefixPercent: number;
  batchEligiblePercent: number;
}

export type SavingsBand = "high" | "normal" | "low";
export function savingsBand(a: WorkloadAnalysis): SavingsBand {
  if (a.totals.savingsMonthly > HIGH_SAVINGS_MONTHLY) return "high";
  if (a.totals.savingsMonthly < LOW_SAVINGS_MONTHLY) return "low";
  return "normal";
}

/**
 * The full results report. Server-renderable (no hooks) so the public report
 * page can prerender it; interactive pieces are passed in as `actions`.
 */
export function ResultsView({
  analysis,
  inputs,
  heading = "Your estimate",
  headingLevel = 2,
  actions,
}: {
  analysis: WorkloadAnalysis;
  inputs?: Record<string, LineInputs>;
  heading?: string;
  headingLevel?: 1 | 2;
  actions?: ReactNode;
}) {
  const { totals, committedCapacity: cc } = analysis;
  const share = totals.currentMonthly > 0 ? totals.savingsMonthly / totals.currentMonthly : 0;
  const band = savingsBand(analysis);
  const H = headingLevel === 1 ? "h1" : "h2";
  const Sub = headingLevel === 1 ? "h2" : "h3";
  const SubSub = headingLevel === 1 ? "h3" : "h4";

  return (
    <section aria-labelledby="results-heading" className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <H id="results-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {heading}
        </H>
        <dl className="grid gap-4 sm:grid-cols-3">
          <Stat label="Current monthly spend" value={formatUsd(totals.currentMonthly)} />
          <Stat label="Optimised monthly spend" value={formatUsd(totals.optimizedMonthly)} />
          <Stat
            label="Annual savings"
            value={formatUsd(totals.savingsAnnual)}
            note={
              totals.savingsMonthly > 0
                ? `${formatUsd(totals.savingsMonthly)}/month · ${formatPercent(share)} less`
                : undefined
            }
            accent
          />
        </dl>
      </div>

      {band === "high" && (
        <div className="rounded-2xl border border-accent/40 bg-accent-soft p-5 sm:p-6">
          <Sub className="text-lg font-semibold text-accent-strong">
            At this scale, committed-capacity pricing could cut a further{" "}
            {formatUsd(cc.extraSavingsAnnual)} a year
          </Sub>
          <p className="mt-2 text-sm text-ink">
            You&apos;re saving more than $1,000 a month, so it&apos;s worth a conversation with
            Meterline. Meterline resells the same models with an assumed flat{" "}
            {formatPercent(cc.discountRate)} off list price for committed volume. On your optimised
            spend that is <strong>{formatUsd(cc.monthlyWithDiscount)}/month</strong> instead of{" "}
            {formatUsd(totals.optimizedMonthly)}, or {formatUsd(cc.extraSavingsAnnual)} a year on
            top of the savings above.
          </p>
          <p className="mt-2 text-xs text-ink-muted">
            The 20% figure is the brief&apos;s stated assumption, not a quote. Save the report below
            and ask for a Meterline call to get real numbers.
          </p>
        </div>
      )}

      {band === "low" && (
        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <Sub className="text-lg font-semibold">
            {totals.savingsMonthly <= 0
              ? "Good news: your setup already looks cost-efficient"
              : `Your setup is already close to optimal (about ${formatUsd(totals.savingsMonthly)} a month to save)`}
          </Sub>
          <p className="mt-2 text-sm text-ink-muted">
            We won&apos;t invent savings that aren&apos;t there. Prices change often, though; leave
            your email below and we&apos;ll tell you when a price drop affects your stack.
          </p>
        </div>
      )}

      {actions}

      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <Sub className="text-lg font-semibold">Where the savings come from</Sub>
        <div className="mt-4">
          <LeverChart levers={totals.levers} total={totals.savingsMonthly} />
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <Sub className="text-lg font-semibold">Workload by workload</Sub>
        <ul className="flex flex-col gap-4">
          {analysis.lines.map((line, i) => (
            <LineCard
              key={line.lineId}
              line={line}
              index={i}
              inputs={inputs?.[line.lineId]}
              Heading={SubSub}
            />
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <Sub className="text-lg font-semibold">Meterline committed-capacity scenario</Sub>
        <p className="mt-2 text-sm text-ink-muted">
          Kept separate from the optimised total. With an assumed flat{" "}
          {formatPercent(cc.discountRate)} off list price, your optimised spend of{" "}
          {formatUsd(totals.optimizedMonthly)}/month would be{" "}
          <strong className="text-ink">{formatUsd(cc.monthlyWithDiscount)}/month</strong> (a further{" "}
          {formatUsd(cc.extraSavingsMonthly)}/month).
        </p>
      </div>

      <details className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <summary className="cursor-pointer text-lg font-semibold">
          Assumptions, sources and limits
        </summary>
        <ul className="mt-4 flex list-disc flex-col gap-2 pl-5 text-sm text-ink-muted">
          {analysis.assumptions.map((a) => (
            <li key={a.id}>{a.text}</li>
          ))}
          <li>
            Prices are list prices from each provider&apos;s official pricing page, checked{" "}
            {analysis.pricesCheckedAt.join(", ")}. Every price and its source is in{" "}
            <a className="underline" href={`${REPO_URL}/blob/main/PRICING_SOURCES.md`}>
              PRICING_SOURCES.md
            </a>
            ; quality tiers and their benchmark evidence are in{" "}
            <a className="underline" href={`${REPO_URL}/blob/main/MODEL_TIERS.md`}>
              MODEL_TIERS.md
            </a>
            .
          </li>
          <li>
            This is an estimate from the numbers you entered, not a quote. A cheaper model in the
            same tier is not guaranteed to give identical output: test on your own traffic first.
          </li>
        </ul>
        <p className="mt-4 text-sm">
          <Link href="/methodology" className="font-medium text-accent-strong underline">
            How TokenWise calculates this
          </Link>
        </p>
      </details>
    </section>
  );
}

function Stat({
  label,
  value,
  note,
  accent,
}: {
  label: string;
  value: string;
  note?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={
        accent
          ? "rounded-2xl border border-accent/30 bg-accent-soft p-5"
          : "rounded-2xl border border-line bg-surface p-5"
      }
    >
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd
        className={`mt-1 text-3xl font-semibold tracking-tight tabular-nums ${accent ? "text-accent-strong" : ""}`}
      >
        {value}
      </dd>
      {note && <dd className="mt-1 text-sm text-ink-muted tabular-nums">{note}</dd>}
    </div>
  );
}

function LineCard({
  line,
  index,
  inputs,
  Heading,
}: {
  line: LineAnalysis;
  index: number;
  inputs?: LineInputs;
  Heading: "h3" | "h4";
}) {
  const title = line.label || `Workload ${index + 1}`;
  const change = line.recommended
    ? `Switch to ${line.recommended.displayName}`
    : line.savingsMonthly > 0
      ? `Keep ${line.current.displayName}, change how you call it`
      : `Keep ${line.current.displayName}`;

  return (
    <li className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <Heading className="text-base font-semibold">{title}</Heading>
        <p className="text-sm text-ink-subtle">
          {TASK_TYPE_LABELS[line.taskType]} · Quality:{" "}
          {QUALITY_REQUIREMENT_LABELS[line.qualityRequirement]}
        </p>
      </div>
      <p className="mt-1 text-xs text-ink-subtle tabular-nums">
        {formatInteger(line.requestsPerMonth)} requests/month
        {inputs &&
          ` · ${formatInteger(inputs.inputTokensPerRequest)} in / ${formatInteger(inputs.outputTokensPerRequest)} out tokens · ${inputs.repeatedPrefixPercent}% repeated prefix · ${inputs.batchEligiblePercent}% can wait 24h`}
      </p>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-ink-subtle">Now</dt>
          <dd className="font-medium">
            {line.current.displayName}{" "}
            <span className="text-ink-muted tabular-nums">
              {formatUsd(line.baselineMonthly)}/mo
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-ink-subtle">Recommended</dt>
          <dd className="font-medium">
            {change}
            {line.routing && (
              <span className="block text-xs font-normal text-ink-muted">
                Route {formatPercent(line.routing.share)} of easy requests to{" "}
                {line.routing.target.displayName}
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-ink-subtle">Optimised</dt>
          <dd className="font-medium tabular-nums">
            {formatUsd(line.optimizedMonthly)}/mo{" "}
            {line.savingsMonthly > 0 && (
              <span className="text-accent-strong">−{formatUsd(line.savingsMonthly)}</span>
            )}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-ink">{line.reason}</p>

      {line.warnings.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 rounded-lg bg-warn-soft px-4 py-3 text-sm text-ink">
          {line.warnings.map((w) => (
            <li key={w}>
              <span aria-hidden="true">⚠︎ </span>
              <span className="sr-only">Note: </span>
              {w}
            </li>
          ))}
        </ul>
      )}

      {line.options.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <caption className="mb-2 text-left text-xs font-medium tracking-wide text-ink-subtle uppercase">
              Top options for this workload
            </caption>
            <thead className="text-xs text-ink-subtle">
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Model
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Tier
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  List price
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  With caching &amp; batch
                </th>
                <th scope="col" className="py-2 font-medium">
                  Trade-off
                </th>
              </tr>
            </thead>
            <tbody>
              {line.options.map((o) => (
                <tr
                  key={`${o.providerId}/${o.modelId}`}
                  className="border-b border-line align-top last:border-0"
                >
                  <th scope="row" className="py-2 pr-3 font-medium">
                    {o.displayName}
                  </th>
                  <td className="py-2 pr-3">{o.tier ? TIER_LABELS[o.tier] : "Unrated"}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">
                    {formatUsd(o.listMonthly)}/mo
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums">
                    {formatUsd(o.optimizedMonthly)}/mo
                  </td>
                  <td className="py-2 text-ink-muted">{o.tradeOff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium text-ink-muted">
          How we got this number
        </summary>
        <ol className="mt-2 flex flex-col gap-2">
          {line.trace.map((step, i) => (
            <li key={i} className="grid grid-cols-[1fr_auto] gap-x-4 border-l-2 border-line pl-3">
              <span className="font-medium">{step.label}</span>
              <span className="tabular-nums">
                {formatUsd(step.monthlyAfter)}/mo
                {step.savings > 0 && (
                  <span className="text-accent-strong"> (−{formatUsd(step.savings)})</span>
                )}
              </span>
              <span className="col-span-2 text-xs text-ink-muted">{step.note}</span>
            </li>
          ))}
        </ol>
      </details>
    </li>
  );
}
