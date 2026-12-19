import {
  analyzeWorkload,
  UnknownModelError,
  type TierLookup,
  type WorkloadAnalysis,
} from "@/lib/cost-engine";
import type { Catalog } from "@/lib/domain/catalog";
import { WorkloadSchema } from "@/lib/domain/workload";

/** 20 lines of JSON is a few KB; anything far beyond that is not a real workload. */
export const MAX_ANALYZE_BODY_BYTES = 64 * 1024;

export type AnalyzeResponse =
  | { status: 200; body: { ok: true; analysis: WorkloadAnalysis } }
  | {
      status: 400 | 413 | 422;
      body: {
        ok: false;
        error: "body_too_large" | "invalid_json" | "invalid_workload" | "unknown_model";
        message: string;
        issues?: { path: string; message: string }[];
      };
    };

/**
 * Validate an untrusted request body and run the deterministic engine.
 * Kept free of Next.js types so it can be unit-tested directly.
 */
export function handleAnalyze(
  rawBody: string,
  catalog: Catalog,
  tiers: TierLookup,
): AnalyzeResponse {
  if (new TextEncoder().encode(rawBody).length > MAX_ANALYZE_BODY_BYTES) {
    return {
      status: 413,
      body: { ok: false, error: "body_too_large", message: "Request body is too large." },
    };
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return {
      status: 400,
      body: { ok: false, error: "invalid_json", message: "Request body is not valid JSON." },
    };
  }

  const parsed = WorkloadSchema.safeParse(json);
  if (!parsed.success) {
    return {
      status: 422,
      body: {
        ok: false,
        error: "invalid_workload",
        message: "The workload is incomplete or has invalid values.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
    };
  }

  try {
    return {
      status: 200,
      body: { ok: true, analysis: analyzeWorkload(parsed.data, catalog, tiers) },
    };
  } catch (error) {
    if (error instanceof UnknownModelError) {
      return {
        status: 422,
        body: { ok: false, error: "unknown_model", message: error.message },
      };
    }
    throw error;
  }
}
