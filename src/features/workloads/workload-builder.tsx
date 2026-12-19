"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CatalogSummary } from "@/lib/catalog/summary";
import { LIMITS, type WorkloadLine } from "@/lib/domain/workload";
import { createInitialDraft, validateDraftLine, type DraftField, type LineErrors } from "./draft";
import { createDraftStore, DRAFT_STORAGE_KEY, type DraftStore } from "./draft-store";
import { LineEditor } from "./line-editor";

const newId = () => crypto.randomUUID();

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

type SubmitState =
  | { status: "idle" }
  | { status: "invalid"; count: number }
  | { status: "valid"; lines: WorkloadLine[] };

const noopSubscribe = () => () => {};
const nullSnapshot = () => null;

export function WorkloadBuilder({ catalog }: { catalog: CatalogSummary }) {
  // The store only exists in the browser: the server can't read the saved draft,
  // and prerendering must not generate random ids. During server render and
  // hydration the snapshot is null, so both sides render the same placeholder.
  const [store] = useState<DraftStore | null>(() =>
    typeof window === "undefined" ? null : createDraftStore(browserStorage(), newId),
  );
  const draft = useSyncExternalStore(
    store?.subscribe ?? noopSubscribe,
    store?.getSnapshot ?? nullSnapshot,
    nullSnapshot,
  );
  const [errors, setErrors] = useState<Record<string, LineErrors>>({});
  const [submitted, setSubmitted] = useState<SubmitState>({ status: "idle" });
  const statusRef = useRef<HTMLDivElement>(null);

  // Keep tabs in sync: another tab editing the draft updates this one.
  useEffect(() => {
    if (!store) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === DRAFT_STORAGE_KEY) store.reload();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [store]);

  if (!draft || !store) {
    return (
      <div
        aria-busy="true"
        className="h-96 animate-pulse rounded-2xl border border-line bg-surface"
      >
        <span className="sr-only">Loading your saved workload…</span>
      </div>
    );
  }

  const validateAll = () => {
    const next: Record<string, LineErrors> = {};
    const lines: WorkloadLine[] = [];
    for (const line of draft.lines) {
      const result = validateDraftLine(line, catalog);
      if (result.ok) lines.push(result.line);
      else next[line.id] = result.errors;
    }
    return { next, lines };
  };

  const handleChange = (id: string, field: DraftField, value: string) => {
    store.dispatch({ type: "update", id, field, value });
    // After a failed submit, clear a field's error as soon as it is edited.
    if (errors[id]?.[field]) {
      setErrors((prev) => {
        const lineErrors = { ...prev[id] };
        delete lineErrors[field];
        return { ...prev, [id]: lineErrors };
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { next, lines } = validateAll();
    setErrors(next);
    const invalidIds = Object.keys(next);
    if (invalidIds.length > 0) {
      setSubmitted({ status: "invalid", count: invalidIds.length });
      // Move focus to the first invalid field so keyboard and screen-reader users land on it.
      const firstLine = draft.lines.find((l) => next[l.id]);
      const firstField = firstLine && Object.keys(next[firstLine.id])[0];
      if (firstLine && firstField)
        document.getElementById(`${firstLine.id}-${firstField}`)?.focus();
      return;
    }
    setSubmitted({ status: "valid", lines });
    requestAnimationFrame(() => statusRef.current?.focus());
  };

  const handleReset = () => {
    if (!window.confirm("Clear all workloads and start over?")) return;
    store.dispatch({ type: "replace", draft: createInitialDraft(newId) });
    setErrors({});
    setSubmitted({ status: "idle" });
  };

  const atLimit = draft.lines.length >= LIMITS.maxLines;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {submitted.status === "invalid" && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {submitted.count === 1 ? "One workload needs" : `${submitted.count} workloads need`}{" "}
          attention. Fix the highlighted fields and try again.
        </div>
      )}

      {draft.lines.map((line, index) => (
        <LineEditor
          key={line.id}
          line={line}
          index={index}
          catalog={catalog}
          errors={errors[line.id]}
          canRemove={draft.lines.length > 1}
          canDuplicate={!atLimit}
          onChange={(field, value) => handleChange(line.id, field, value)}
          onDuplicate={() => store.dispatch({ type: "duplicate", id: line.id, newId: newId() })}
          onRemove={() => store.dispatch({ type: "remove", id: line.id })}
        />
      ))}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => store.dispatch({ type: "add", id: newId() })}
            disabled={atLimit}
            className="min-h-11 rounded-lg border border-dashed border-line-strong bg-surface px-5 text-sm font-semibold hover:border-ink-subtle disabled:opacity-50"
          >
            + Add another workload
          </button>
          {atLimit && (
            <p className="text-xs text-ink-subtle">Up to {LIMITS.maxLines} workloads per report.</p>
          )}
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-11 rounded-lg px-5 text-sm font-medium text-ink-muted hover:text-ink"
          >
            Start over
          </button>
          <button
            type="submit"
            className="min-h-11 rounded-lg bg-ink px-6 text-sm font-semibold text-white shadow-sm hover:bg-ink/90"
          >
            Calculate savings
          </button>
        </div>
      </div>

      <p className="text-xs text-ink-subtle">
        Your draft is saved in this browser only, so it survives a reload.
      </p>

      {submitted.status === "valid" && (
        <div
          ref={statusRef}
          tabIndex={-1}
          role="status"
          className="rounded-lg border border-accent/30 bg-accent-soft px-4 py-3 text-sm text-accent-strong"
        >
          {submitted.lines.length === 1
            ? "Your workload is"
            : `All ${submitted.lines.length} workloads are`}{" "}
          valid. The cost engine is still being built, so savings can&apos;t be calculated yet.
        </div>
      )}
    </form>
  );
}
