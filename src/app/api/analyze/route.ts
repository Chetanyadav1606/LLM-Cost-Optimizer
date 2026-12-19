import { catalog } from "@/lib/catalog";
import { tierLookup } from "@/lib/catalog/tiers";
import { handleAnalyze, MAX_ANALYZE_BODY_BYTES } from "@/server/analyze-request";

/** Deterministic cost analysis. No LLM is involved anywhere in this route. */
export async function POST(request: Request) {
  // Reject oversized bodies before reading them; handleAnalyze re-checks the actual size.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_ANALYZE_BODY_BYTES) {
    return Response.json(
      { ok: false, error: "body_too_large", message: "Request body is too large." },
      { status: 413 },
    );
  }
  const result = handleAnalyze(await request.text(), catalog, tierLookup);
  return Response.json(result.body, { status: result.status });
}
