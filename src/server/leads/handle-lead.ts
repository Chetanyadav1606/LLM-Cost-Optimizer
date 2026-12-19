import { z } from "zod";
import { formatUsd } from "@/lib/format";
import type { EmailMessage, EmailSender } from "../email";
import { checkRateLimits, RATE_RULES } from "../rate-limit";
import { SLUG_PATTERN } from "../reports/public-report";
import type { Stores } from "../store/types";

export const MAX_LEAD_BODY_BYTES = 4 * 1024;
export const SPEND_BANDS = ["under_1k", "1k_10k", "10k_50k", "50k_plus"] as const;
export const SPEND_BAND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  under_1k: "Under $1k / month",
  "1k_10k": "$1k–$10k / month",
  "10k_50k": "$10k–$50k / month",
  "50k_plus": "Over $50k / month",
};

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

export const LeadSchema = z.object({
  reportSlug: z.string().regex(SLUG_PATTERN),
  kind: z.enum(["report", "price_alert"]),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  company: optionalText(120),
  role: optionalText(80),
  spendBand: z
    .enum(SPEND_BANDS)
    .optional()
    .nullable()
    .transform((v) => v ?? null),
  /** Honeypot: hidden from people, filled in by naive bots. */
  website: z.string().max(200).optional(),
  wantsCall: z.boolean().optional(),
});

export interface LeadDeps {
  stores: Stores;
  persistent: boolean;
  email: EmailSender | null;
  subject: string;
  now: () => number;
  newId: () => string;
  baseUrl: string;
}

type LeadResponse =
  | { status: 201; body: { ok: true; emailSent: boolean } }
  | { status: number; body: { ok: false; error: string; message: string; issues?: string[] } };

const fail = (status: number, error: string, message: string, issues?: string[]): LeadResponse => ({
  status,
  body: { ok: false, error, message, ...(issues ? { issues } : {}) },
});

/**
 * Save a lead against an existing report, then send the email. The lead is
 * stored before the email is attempted, so an email failure never loses it.
 */
export async function handleLead(rawBody: string, deps: LeadDeps): Promise<LeadResponse> {
  if (!deps.persistent)
    return fail(503, "storage_unavailable", "Saving isn't available right now.");
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return fail(400, "invalid_json", "Request body is not valid JSON.");
  }
  const parsed = LeadSchema.safeParse(json);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => String(i.path[0])))];
    return fail(
      422,
      "invalid_lead",
      fields.includes("email")
        ? "Please enter a valid email address."
        : "Some details are invalid.",
      fields,
    );
  }
  const lead = parsed.data;

  const wait = await checkRateLimits(
    deps.stores.rateLimits,
    deps.subject,
    [RATE_RULES.leads],
    deps.now(),
  );
  if (wait !== null) return fail(429, "rate_limited", "Too many requests. Please try again later.");

  // Bots get the same success response, but nothing is stored or sent.
  if (lead.website) return { status: 201, body: { ok: true, emailSent: false } };

  const report = await deps.stores.reports.get(lead.reportSlug);
  if (!report) return fail(404, "report_not_found", "That report no longer exists.");

  const id = deps.newId();
  const role = lead.wantsCall
    ? [lead.role, "wants Meterline call"].filter(Boolean).join(" · ")
    : lead.role;
  await deps.stores.leads.create({
    id,
    reportSlug: lead.reportSlug,
    kind: lead.kind,
    email: lead.email,
    company: lead.company,
    role,
    spendBand: lead.spendBand,
    ipHash: deps.subject,
    createdAt: new Date(deps.now()).toISOString(),
  });

  if (!deps.email) {
    await deps.stores.leads.setEmailStatus(id, "skipped");
    return { status: 201, body: { ok: true, emailSent: false } };
  }
  try {
    await deps.email.send(
      buildEmail(
        lead.kind,
        lead.email,
        `${deps.baseUrl}/r/${lead.reportSlug}`,
        report.analysis.totals,
      ),
    );
    await deps.stores.leads.setEmailStatus(id, "sent");
    return { status: 201, body: { ok: true, emailSent: true } };
  } catch {
    await deps.stores.leads.setEmailStatus(id, "failed").catch(() => {});
    return { status: 201, body: { ok: true, emailSent: false } };
  }
}

export function buildEmail(
  kind: "report" | "price_alert",
  to: string,
  url: string,
  totals: { currentMonthly: number; optimizedMonthly: number; savingsAnnual: number },
): EmailMessage {
  const summary = `Current spend ${formatUsd(totals.currentMonthly)}/month, optimised ${formatUsd(totals.optimizedMonthly)}/month, ${formatUsd(totals.savingsAnnual)} a year in savings.`;
  const subject =
    kind === "price_alert"
      ? "You're on the TokenWise price-drop list"
      : "Your TokenWise LLM cost report";
  const intro =
    kind === "price_alert"
      ? "We'll email you when a provider price change affects the stack in this report."
      : "Here is your LLM cost report.";
  const text = `${intro}\n\n${summary}\n\nView the report: ${url}\n\nYou received this because you asked for it on TokenWise. Reply to this email to be removed.`;
  const html = `<p>${intro}</p><p>${summary}</p><p><a href="${url}">View your report</a></p><p style="color:#6b7280;font-size:12px">You received this because you asked for it on TokenWise. Reply to this email to be removed.</p>`;
  return { to, subject, text, html };
}
