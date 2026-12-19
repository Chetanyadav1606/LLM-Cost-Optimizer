import clsx from "clsx";
import type { ReactNode } from "react";

export const inputClass =
  "block w-full min-h-11 rounded-lg border bg-surface px-3 text-sm text-ink shadow-xs transition-colors placeholder:text-ink-subtle disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-subtle";

export function inputStateClass(error?: string) {
  return error ? "border-danger" : "border-line-strong hover:border-ink-subtle";
}

export function InferredBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-inferred-soft px-2 py-0.5 text-xs font-medium text-inferred">
      AI estimate<span className="sr-only">: please check this value</span>
    </span>
  );
}

/** Ids for the hint and error text an input should reference via aria-describedby. */
export function describedBy(id: string, hint?: ReactNode, error?: string) {
  return (
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") ||
    undefined
  );
}

export function Field({
  id,
  label,
  hint,
  error,
  inferred,
  className,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  inferred?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={clsx("flex flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {inferred && <InferredBadge />}
      </div>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-xs leading-5 text-ink-subtle">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
