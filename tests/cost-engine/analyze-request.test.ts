import { describe, expect, it } from "vitest";
import { handleAnalyze, MAX_ANALYZE_BODY_BYTES } from "@/server/analyze-request";
import { catalog, line, tiers } from "./fixtures";

describe("handleAnalyze (POST /api/analyze)", () => {
  it("returns a deterministic analysis for a valid workload", () => {
    const res = handleAnalyze(JSON.stringify({ lines: [line()] }), catalog, tiers);
    expect(res.status).toBe(200);
    if (!res.body.ok) throw new Error("expected ok");
    expect(res.body.analysis.totals.currentMonthly).toBe(4_000);
  });

  it("rejects malformed JSON with 400", () => {
    expect(handleAnalyze("{lines:", catalog, tiers)).toMatchObject({
      status: 400,
      body: { error: "invalid_json" },
    });
  });

  it("rejects schema-invalid workloads with 422 and field paths", () => {
    const res = handleAnalyze(
      JSON.stringify({ lines: [{ ...line(), requestsPerMonth: -5 }] }),
      catalog,
      tiers,
    );
    expect(res.status).toBe(422);
    if (res.body.ok) throw new Error("expected error");
    expect(res.body.issues?.[0].path).toBe("lines.0.requestsPerMonth");
  });

  it("rejects models missing from the catalog with 422", () => {
    const res = handleAnalyze(
      JSON.stringify({ lines: [line({ modelId: "nope" })] }),
      catalog,
      tiers,
    );
    expect(res).toMatchObject({ status: 422, body: { error: "unknown_model" } });
  });

  it("rejects oversized bodies with 413", () => {
    const res = handleAnalyze("x".repeat(MAX_ANALYZE_BODY_BYTES + 1), catalog, tiers);
    expect(res.status).toBe(413);
  });
});
