import { analyzeWorkload, UnknownModelError, type TierLookup } from "@/lib/cost-engine";
import type { Catalog } from "@/lib/domain/catalog";
import { WorkloadSchema } from "@/lib/domain/workload";
import { checkRateLimits, RATE_RULES } from "../rate-limit";
import type { Stores } from "../store/types";
import { SLUG_PATTERN, toPublicReport, type PublicReport } from "./public-report";

export const MAX_REPORT_BODY_BYTES = 64 * 1024;

type Fail = { status: 400 | 422 | 429 | 503; body: { ok: false; error: string; message: string } };
const fail = (status: Fail["status"], error: string, message: string): Fail => ({
  status,
  body: { ok: false, error, message },
});

export interface ReportDeps {
  stores: Stores;
  /** False when reports can't be kept (production without a database). */
  persistent: boolean;
  catalog: Catalog;
  tiers: TierLookup;
  subject: string;
  now: () => number;
  newSlug: () => string;
  baseUrl: string;
}

/**
 * Persist a report. The client sends only the workload; the analysis is
 * recomputed on the server so a stored report can't contain forged numbers.
 */
export async function handleCreateReport(
  rawBody: string,
  deps: ReportDeps,
): Promise<{ status: 201; body: { ok: true; slug: string; url: string } } | Fail> {
  if (!deps.persistent) {
    return fail(503, "storage_unavailable", "Saving reports isn't available right now.");
  }
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return fail(400, "invalid_json", "Request body is not valid JSON.");
  }
  const parsed = WorkloadSchema.safeParse(json);
  if (!parsed.success) return fail(422, "invalid_workload", "The workload is invalid.");

  const wait = await checkRateLimits(
    deps.stores.rateLimits,
    deps.subject,
    [RATE_RULES.reports],
    deps.now(),
  );
  if (wait !== null)
    return fail(429, "rate_limited", "Too many reports in a short time. Try again later.");

  let analysis;
  try {
    analysis = analyzeWorkload(parsed.data, deps.catalog, deps.tiers);
  } catch (e) {
    if (e instanceof UnknownModelError) return fail(422, "unknown_model", e.message);
    throw e;
  }
  const slug = deps.newSlug();
  await deps.stores.reports.create({
    slug,
    createdAt: new Date(deps.now()).toISOString(),
    workload: parsed.data.lines,
    analysis,
  });
  return { status: 201, body: { ok: true, slug, url: `${deps.baseUrl}/r/${slug}` } };
}

export async function getPublicReport(stores: Stores, slug: string): Promise<PublicReport | null> {
  if (!SLUG_PATTERN.test(slug)) return null;
  const stored = await stores.reports.get(slug);
  return stored ? toPublicReport(stored) : null;
}
