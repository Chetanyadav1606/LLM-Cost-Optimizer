"use client";

import { useId, useState } from "react";
import type { SavingsBand } from "./results-view";

export type ShareState =
  | { status: "saving" }
  | { status: "ready"; slug: string; url: string }
  | { status: "unavailable"; message: string };

const SPEND_BANDS = [
  ["", "Prefer not to say"],
  ["under_1k", "Under $1k / month"],
  ["1k_10k", "$1k–$10k / month"],
  ["10k_50k", "$10k–$50k / month"],
  ["50k_plus", "Over $50k / month"],
] as const;

type FormState =
  | { status: "idle" }
  | { status: "sending" }
  | { status: "error"; message: string }
  | { status: "done"; emailSent: boolean };

const input =
  "min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm placeholder:text-ink-subtle";

/** Share link + email capture, shown only after results are on screen. */
export function ReportActions({ share, band }: { share: ShareState; band: SavingsBand }) {
  return (
    <div id="save" className="grid gap-4 lg:grid-cols-2">
      <ShareBox share={share} />
      <LeadForm share={share} kind={band === "low" ? "price_alert" : "report"} band={band} />
    </div>
  );
}

function ShareBox({ share }: { share: ShareState }) {
  const id = useId();
  const [copied, setCopied] = useState(false);

  return (
    <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h3 className="text-base font-semibold">Share this report</h3>
      {share.status === "saving" && (
        <p className="mt-2 text-sm text-ink-muted" aria-live="polite">
          Creating your link…
        </p>
      )}
      {share.status === "unavailable" && (
        <p className="mt-2 text-sm text-ink-muted">{share.message}</p>
      )}
      {share.status === "ready" && (
        <>
          <label htmlFor={`${id}-url`} className="mt-2 block text-sm text-ink-muted">
            Anyone with this link sees the models, volumes and savings, never your email.
          </label>
          <div className="mt-3 flex gap-2">
            <input
              id={`${id}-url`}
              readOnly
              value={share.url}
              onFocus={(e) => e.currentTarget.select()}
              className={`${input} font-mono text-xs`}
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(share.url);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  document.getElementById(`${id}-url`)?.focus();
                }
              }}
              className="min-h-11 shrink-0 rounded-lg bg-ink px-4 text-sm font-semibold text-white hover:bg-ink/90"
            >
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
          <p className="mt-3 text-sm">
            <a
              className="font-medium text-accent-strong underline"
              href={`https://x.com/intent/post?text=${encodeURIComponent("My LLM bill could be lower. Here's the breakdown:")}&url=${encodeURIComponent(share.url)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Post on X
            </a>
            <span className="text-ink-subtle"> · </span>
            <a className="font-medium text-accent-strong underline" href={`/r/${share.slug}`}>
              Open public view
            </a>
          </p>
        </>
      )}
    </div>
  );
}

function LeadForm({
  share,
  kind,
  band,
}: {
  share: ShareState;
  kind: "report" | "price_alert";
  band: SavingsBand;
}) {
  const id = useId();
  const [state, setState] = useState<FormState>({ status: "idle" });
  const [emailError, setEmailError] = useState<string | null>(null);
  const ready = share.status === "ready";

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (share.status !== "ready") return;
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError("Please enter a valid email address.");
      document.getElementById(`${id}-email`)?.focus();
      return;
    }
    setEmailError(null);
    setState({ status: "sending" });
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reportSlug: share.slug,
          kind,
          email,
          company: String(data.get("company") ?? ""),
          role: String(data.get("role") ?? ""),
          spendBand: String(data.get("spendBand") ?? "") || null,
          wantsCall: data.get("wantsCall") === "on",
          website: String(data.get("website") ?? ""),
        }),
      });
      const body = (await res.json().catch(() => null)) as
        { ok: true; emailSent: boolean } | { ok: false; message: string } | null;
      if (!body || !body.ok) {
        setState({
          status: "error",
          message: body && !body.ok ? body.message : "Something went wrong. Please try again.",
        });
        return;
      }
      setState({ status: "done", emailSent: body.emailSent });
    } catch {
      setState({ status: "error", message: "We couldn't reach the server. Please try again." });
    }
  };

  if (state.status === "done") {
    return (
      <div className="rounded-2xl border border-accent/30 bg-accent-soft p-5 sm:p-6" role="status">
        <h3 className="text-base font-semibold">
          {kind === "price_alert" ? "You're on the list" : "Report saved"}
        </h3>
        <p className="mt-2 text-sm text-ink">
          {state.emailSent
            ? "Check your inbox for the link."
            : "Saved. We couldn't send the email just now, but your share link works and keeps working."}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
      aria-labelledby={`${id}-title`}
    >
      <h3 id={`${id}-title`} className="text-base font-semibold">
        {kind === "price_alert" ? "Tell me when prices drop for my stack" : "Email me this report"}
      </h3>
      <p className="mt-1 text-sm text-ink-muted">
        {kind === "price_alert"
          ? "One email when a price change affects these models. No newsletter."
          : "We'll send the link so you can come back to it. Company, role and spend are optional."}
      </p>
      <div className="mt-4 flex flex-col gap-3">
        <div>
          <label htmlFor={`${id}-email`} className="text-sm font-medium">
            Work email
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? `${id}-email-error` : undefined}
            className={`${input} mt-1`}
          />
          {emailError && (
            <p id={`${id}-email-error`} className="mt-1 text-sm text-danger">
              {emailError}
            </p>
          )}
        </div>
        {kind === "report" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-company`} className="text-sm font-medium">
                Company <span className="font-normal text-ink-subtle">(optional)</span>
              </label>
              <input
                id={`${id}-company`}
                name="company"
                autoComplete="organization"
                maxLength={120}
                className={`${input} mt-1`}
              />
            </div>
            <div>
              <label htmlFor={`${id}-role`} className="text-sm font-medium">
                Role <span className="font-normal text-ink-subtle">(optional)</span>
              </label>
              <input
                id={`${id}-role`}
                name="role"
                autoComplete="organization-title"
                maxLength={80}
                className={`${input} mt-1`}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-spend`} className="text-sm font-medium">
                Monthly LLM spend <span className="font-normal text-ink-subtle">(optional)</span>
              </label>
              <select
                id={`${id}-spend`}
                name="spendBand"
                className={`${input} mt-1`}
                defaultValue=""
              >
                {SPEND_BANDS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            {band === "high" && (
              <label className="flex items-start gap-2 text-sm sm:col-span-2">
                <input type="checkbox" name="wantsCall" className="mt-1 size-4 accent-accent" />
                <span>I&apos;d like a call with Meterline about committed-capacity pricing</span>
              </label>
            )}
          </div>
        )}
        {/* Honeypot: invisible to people and screen readers. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={`${id}-website`}>Website</label>
          <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" />
        </div>
        {state.status === "error" && (
          <p
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
          >
            {state.message}
          </p>
        )}
        {!ready && share.status === "unavailable" && (
          <p className="text-sm text-ink-muted">Saving isn&apos;t available right now.</p>
        )}
        <button
          type="submit"
          disabled={!ready || state.status === "sending"}
          className="min-h-11 rounded-lg bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-strong disabled:opacity-60"
        >
          {state.status === "sending"
            ? "Saving…"
            : kind === "price_alert"
              ? "Notify me"
              : "Email me the report"}
        </button>
        <p className="text-xs text-ink-subtle">
          We store your email only to send this and, if you ask, to contact you about Meterline.
        </p>
      </div>
    </form>
  );
}
