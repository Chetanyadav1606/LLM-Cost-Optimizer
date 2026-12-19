"use client";

import { useId, useState } from "react";
import type { DraftLine } from "./draft";

const MAX_CHARS = 2_000;

export type IntakeResult =
  { ok: true; lines: DraftLine[]; unmatched: string } | { ok: false; message: string };

export type ParseIntakeFn = (description: string) => Promise<IntakeResult>;

export const parseIntakeViaApi: ParseIntakeFn = async (description) => {
  try {
    const res = await fetch("/api/intake/parse", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ description }),
    });
    const body = (await res.json().catch(() => null)) as
      { ok: true; lines: DraftLine[]; unmatched: string } | { ok: false; message: string } | null;
    if (!body)
      return {
        ok: false,
        message: "The AI reader is unavailable right now. Please fill in the form below.",
      };
    return body;
  } catch {
    return {
      ok: false,
      message: "We couldn't reach the AI reader. Please fill in the form below.",
    };
  }
};

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; count: number; unmatched: string };

const EXAMPLE =
  "Our support chatbot runs on Claude Sonnet 5.5, about 20k conversations a day with a 3,000-token system prompt and short replies. We also summarise 50k tickets a month overnight with GPT-6.2 Sol; it doesn't need to be the best model.";

/**
 * Optional plain-English entry. The AI only proposes form values; nothing is
 * calculated until the user reviews the form and presses Calculate.
 */
export function IntakePanel({
  enabled,
  parse = parseIntakeViaApi,
  onProposed,
}: {
  enabled: boolean;
  parse?: ParseIntakeFn;
  onProposed: (lines: DraftLine[]) => void;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });

  if (!enabled) {
    return (
      <p className="rounded-xl border border-line bg-surface px-5 py-4 text-sm text-ink-muted">
        The plain-English AI reader is turned off right now. Fill in the form below; everything else
        works as normal.
      </p>
    );
  }

  const submit = async () => {
    if (text.trim().length < 10) {
      setState({
        status: "error",
        message: "Please describe your LLM usage in a sentence or two.",
      });
      return;
    }
    setState({ status: "loading" });
    const result = await parse(text.trim());
    if (!result.ok) {
      setState({ status: "error", message: result.message });
      return;
    }
    onProposed(result.lines);
    setState({ status: "done", count: result.lines.length, unmatched: result.unmatched });
  };

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6"
    >
      <h2 id={`${id}-title`} className="text-lg font-semibold">
        Describe it in plain English <span className="font-normal text-ink-subtle">(optional)</span>
      </h2>
      <p id={`${id}-hint`} className="mt-1 text-sm text-ink-muted">
        Name the models, what they do and roughly how much traffic. AI fills in the form below for
        you to check. It never calculates costs; that&apos;s done by fixed rules.
      </p>
      <label htmlFor={`${id}-text`} className="sr-only">
        Workload description
      </label>
      <textarea
        id={`${id}-text`}
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
        maxLength={MAX_CHARS}
        rows={4}
        aria-describedby={`${id}-hint ${id}-count`}
        placeholder={EXAMPLE}
        className="mt-3 w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm placeholder:text-ink-subtle"
      />
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span id={`${id}-count`} className="text-xs text-ink-subtle">
          {text.length.toLocaleString("en-US")} / {MAX_CHARS.toLocaleString("en-US")} characters.
          Don&apos;t include secrets or customer data.
        </span>
        <button
          type="button"
          onClick={submit}
          disabled={state.status === "loading"}
          className="min-h-11 rounded-lg bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-strong disabled:opacity-60"
        >
          {state.status === "loading" ? "Reading…" : "Fill in the form for me"}
        </button>
      </div>
      <div aria-live="polite" className="mt-3 text-sm empty:hidden">
        {state.status === "error" && (
          <p
            role="alert"
            className="rounded-lg border border-warn/30 bg-warn-soft px-4 py-3 text-ink"
          >
            {state.message}
          </p>
        )}
        {state.status === "done" && (
          <p className="rounded-lg border border-accent/30 bg-accent-soft px-4 py-3 text-ink">
            Added {state.count === 1 ? "1 workload" : `${state.count} workloads`} below. Check every
            field marked &ldquo;AI estimate&rdquo;, then press Calculate.
            {state.unmatched && <> Not used: {state.unmatched}</>}
          </p>
        )}
      </div>
    </section>
  );
}
