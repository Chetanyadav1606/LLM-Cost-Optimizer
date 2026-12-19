"use client";

import clsx from "clsx";
import type { CatalogSummary } from "@/lib/catalog/summary";
import {
  QUALITY_REQUIREMENT_LABELS,
  QUALITY_REQUIREMENTS,
  TASK_TYPE_LABELS,
  TASK_TYPES,
  type OriginTrackedField,
} from "@/lib/domain/workload";
import { formatCompact, parseQuantity } from "@/lib/parse-quantity";
import type { DraftField, DraftLine, LineErrors } from "./draft";
import { describedBy, Field, InferredBadge, inputClass, inputStateClass } from "./fields";

const QUALITY_HINTS: Record<(typeof QUALITY_REQUIREMENTS)[number], string> = {
  frontier: "Only top-tier models for this task.",
  good_enough: "A strong mid-tier model is fine.",
  cheapest: "Lowest cost that handles the task.",
};

const SIZE_LABELS = { flagship: "flagship", mid: "mid-tier", small: "small" } as const;

interface Props {
  line: DraftLine;
  index: number;
  catalog: CatalogSummary;
  errors?: LineErrors;
  canRemove: boolean;
  canDuplicate: boolean;
  onChange: (field: DraftField, value: string) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

export function LineEditor({
  line,
  index,
  catalog,
  errors = {},
  canRemove,
  canDuplicate,
  onChange,
  onDuplicate,
  onRemove,
}: Props) {
  const fid = (field: DraftField) => `${line.id}-${field}`;
  const inferred = (field: OriginTrackedField) => line.fieldOrigins?.[field] === "inferred";
  const provider = catalog.providers.find((p) => p.id === line.providerId);
  const title = line.label.trim() || `Workload ${index + 1}`;

  const text = (
    field: DraftField,
    props: { hint?: string; placeholder?: string; inputMode?: "numeric" | "decimal" },
  ) => (
    <input
      id={fid(field)}
      type="text"
      autoComplete="off"
      inputMode={props.inputMode}
      placeholder={props.placeholder}
      value={line[field]}
      onChange={(e) => onChange(field, e.target.value)}
      aria-invalid={errors[field] ? true : undefined}
      aria-describedby={describedBy(fid(field), props.hint, errors[field])}
      className={clsx(inputClass, inputStateClass(errors[field]))}
    />
  );

  const requests = parseQuantity(line.requestsPerMonth);
  const requestsHint =
    requests && requests > 0
      ? `≈ ${formatCompact(requests / 30)} per day. You can type 40k or 1.2M.`
      : "You can type 40k or 1.2M.";
  const inputHint =
    "Everything sent per request: system prompt, context and the user message. 1,000 tokens ≈ 750 English words.";
  const outputHint = "Typical length of the model's reply.";
  const prefixHint =
    "Share of each prompt that is identical across requests (system prompt, shared documents). Used for prompt-caching savings.";
  const batchHint =
    "Share of requests that can wait up to 24 hours, such as nightly jobs or backfills. Used for batch-pricing savings.";

  return (
    <section
      aria-labelledby={`${line.id}-title`}
      className="rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id={`${line.id}-title`} className="text-lg font-semibold tracking-tight">
          <span className="mr-2 font-mono text-sm text-ink-subtle">
            {String(index + 1).padStart(2, "0")}
          </span>
          {title}
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onDuplicate}
            disabled={!canDuplicate}
            aria-label={`Duplicate ${title}`}
            className="min-h-10 rounded-lg border border-line-strong px-3 text-sm font-medium hover:bg-canvas disabled:opacity-50"
          >
            Duplicate
          </button>
          <button
            type="button"
            onClick={onRemove}
            disabled={!canRemove}
            aria-label={`Remove ${title}`}
            className="min-h-10 rounded-lg border border-line-strong px-3 text-sm font-medium text-danger hover:bg-danger-soft disabled:opacity-50"
          >
            Remove
          </button>
        </div>
      </div>

      {line.aiNotes && line.aiNotes.length > 0 && (
        <div className="mt-4 rounded-lg border border-inferred/20 bg-inferred-soft px-4 py-3 text-sm text-ink">
          <p className="font-semibold text-inferred">What the AI assumed</p>
          <ul className="mt-1 list-disc pl-5 text-ink-muted">
            {line.aiNotes.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-ink-subtle">
            Fields marked &ldquo;AI estimate&rdquo; were guessed. Check them before calculating.
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Field
          id={fid("label")}
          label="Name (optional)"
          error={errors.label}
          className="sm:col-span-2"
        >
          {text("label", { placeholder: "e.g. Support chatbot, nightly ticket tagging" })}
        </Field>

        <Field
          id={fid("providerId")}
          label="Provider"
          error={errors.providerId}
          inferred={inferred("providerId")}
        >
          <select
            id={fid("providerId")}
            value={line.providerId}
            onChange={(e) => onChange("providerId", e.target.value)}
            aria-invalid={errors.providerId ? true : undefined}
            aria-describedby={describedBy(fid("providerId"), undefined, errors.providerId)}
            className={clsx(inputClass, inputStateClass(errors.providerId))}
          >
            <option value="">Choose a provider…</option>
            {catalog.providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>

        <Field
          id={fid("modelId")}
          label="Current model"
          error={errors.modelId}
          inferred={inferred("modelId")}
        >
          <select
            id={fid("modelId")}
            value={line.modelId}
            disabled={!provider}
            onChange={(e) => onChange("modelId", e.target.value)}
            aria-invalid={errors.modelId ? true : undefined}
            aria-describedby={describedBy(fid("modelId"), undefined, errors.modelId)}
            className={clsx(inputClass, inputStateClass(errors.modelId))}
          >
            <option value="">{provider ? "Choose a model…" : "Choose a provider first"}</option>
            {provider?.models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.displayName} ({SIZE_LABELS[m.sizeClass]})
              </option>
            ))}
          </select>
        </Field>

        <Field id={fid("taskType")} label="Task type" inferred={inferred("taskType")}>
          <select
            id={fid("taskType")}
            value={line.taskType}
            onChange={(e) => onChange("taskType", e.target.value)}
            className={clsx(inputClass, inputStateClass())}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>

        <fieldset className="flex flex-col gap-1.5 sm:col-span-2">
          <legend className="mb-1.5 flex w-full items-center justify-between gap-2 text-sm font-medium">
            Quality requirement
            {inferred("qualityRequirement") && <InferredBadge />}
          </legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {QUALITY_REQUIREMENTS.map((q) => (
              <label
                key={q}
                className={clsx(
                  "flex cursor-pointer flex-col gap-0.5 rounded-lg border p-3 text-sm transition-colors has-focus-visible:outline-2 has-focus-visible:outline-accent",
                  line.qualityRequirement === q
                    ? "border-accent bg-accent-soft"
                    : "border-line-strong hover:border-ink-subtle",
                )}
              >
                <span className="flex items-center gap-2 font-medium">
                  <input
                    type="radio"
                    name={fid("qualityRequirement")}
                    value={q}
                    checked={line.qualityRequirement === q}
                    onChange={() => onChange("qualityRequirement", q)}
                    className="accent-accent"
                  />
                  {QUALITY_REQUIREMENT_LABELS[q]}
                </span>
                <span className="pl-6 text-xs text-ink-muted">{QUALITY_HINTS[q]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="mt-6 grid gap-5 border-t border-line pt-6 sm:grid-cols-3">
        <Field
          id={fid("requestsPerMonth")}
          label="Requests per month"
          hint={requestsHint}
          error={errors.requestsPerMonth}
          inferred={inferred("requestsPerMonth")}
        >
          {text("requestsPerMonth", {
            hint: requestsHint,
            placeholder: "40,000",
            inputMode: "decimal",
          })}
        </Field>
        <Field
          id={fid("inputTokensPerRequest")}
          label="Avg. input tokens"
          hint={inputHint}
          error={errors.inputTokensPerRequest}
          inferred={inferred("inputTokensPerRequest")}
        >
          {text("inputTokensPerRequest", {
            hint: inputHint,
            placeholder: "2,000",
            inputMode: "decimal",
          })}
        </Field>
        <Field
          id={fid("outputTokensPerRequest")}
          label="Avg. output tokens"
          hint={outputHint}
          error={errors.outputTokensPerRequest}
          inferred={inferred("outputTokensPerRequest")}
        >
          {text("outputTokensPerRequest", {
            hint: outputHint,
            placeholder: "400",
            inputMode: "decimal",
          })}
        </Field>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Field
          id={fid("repeatedPrefixPercent")}
          label="Repeated prefix (% of input)"
          hint={prefixHint}
          error={errors.repeatedPrefixPercent}
          inferred={inferred("repeatedPrefixPercent")}
        >
          {text("repeatedPrefixPercent", { hint: prefixHint, inputMode: "decimal" })}
        </Field>
        <Field
          id={fid("batchEligiblePercent")}
          label="Can wait 24h (% of requests)"
          hint={batchHint}
          error={errors.batchEligiblePercent}
          inferred={inferred("batchEligiblePercent")}
        >
          {text("batchEligiblePercent", { hint: batchHint, inputMode: "decimal" })}
        </Field>
      </div>
    </section>
  );
}
