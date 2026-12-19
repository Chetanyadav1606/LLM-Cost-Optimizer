import { describe, expect, it } from "vitest";
import { normalizeIntake } from "@/lib/ai/normalize-intake";
import type { CatalogSummary } from "@/lib/catalog/summary";

const catalog: CatalogSummary = {
  providers: [
    {
      id: "openai",
      name: "OpenAI",
      models: [{ id: "gpt-6.2-sol", displayName: "GPT-6.2 Sol", sizeClass: "mid" }],
    },
    {
      id: "groq",
      name: "Groq",
      models: [{ id: "openai/gpt-oss-120b", displayName: "GPT-OSS 120B", sizeClass: "flagship" }],
    },
  ],
};
let n = 0;
const newId = () => `id-${++n}`;

const line = (over: Record<string, unknown> = {}) => ({
  label: "Support bot",
  providerId: "openai",
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 300000,
  inputTokensPerRequest: 1200,
  outputTokensPerRequest: 300,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPercent: 60,
  batchEligiblePercent: 0,
  inferredFields: ["inputTokensPerRequest", "outputTokensPerRequest"],
  notes: "Assumed typical chat turn sizes.",
  ...over,
});
const out = (lines: unknown[], unmatched = "") => JSON.stringify({ lines, unmatched });

describe("normalizeIntake (LLM output validation)", () => {
  it("rejects output that is not JSON", () => {
    const r = normalizeIntake("Sure! Here are your workloads: ...", catalog, newId);
    expect(r).toMatchObject({ ok: false, reason: "not_json" });
  });

  it("rejects JSON that doesn't match the schema", () => {
    const wrongType = normalizeIntake(out([line({ requestsPerMonth: "lots" })]), catalog, newId);
    expect(wrongType).toMatchObject({ ok: false, reason: "schema_mismatch" });
    const badEnum = normalizeIntake(out([line({ taskType: "poetry" })]), catalog, newId);
    expect(badEnum).toMatchObject({ ok: false, reason: "schema_mismatch" });
    const missingKey = normalizeIntake(JSON.stringify({ lines: [line()] }), catalog, newId);
    expect(missingKey).toMatchObject({ ok: false, reason: "schema_mismatch" });
  });

  it("treats an empty extraction as a failure so the user falls back to the form", () => {
    expect(normalizeIntake(out([]), catalog, newId)).toMatchObject({
      ok: false,
      reason: "no_lines",
    });
  });

  it("converts a valid line into an editable draft line with origins", () => {
    const r = normalizeIntake(out([line()]), catalog, newId);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const [l] = r.lines;
    expect(l).toMatchObject({
      providerId: "openai",
      modelId: "gpt-6.2-sol",
      requestsPerMonth: "300000",
      inputTokensPerRequest: "1200",
      repeatedPrefixPercent: "60",
    });
    expect(l!.fieldOrigins).toMatchObject({
      requestsPerMonth: "user",
      inputTokensPerRequest: "inferred",
      outputTokensPerRequest: "inferred",
    });
    expect(l!.aiNotes).toContain("Assumed typical chat turn sizes.");
  });

  it("blanks models that aren't in the catalog instead of guessing", () => {
    const r = normalizeIntake(
      out([line({ providerId: "openai", modelId: "gpt-9-ultra" })]),
      catalog,
      newId,
    );
    if (!r.ok) throw new Error("expected ok");
    expect(r.lines[0]).toMatchObject({ providerId: "openai", modelId: "" });
    expect(r.lines[0]!.fieldOrigins?.modelId).toBeUndefined();
    expect(r.lines[0]!.aiNotes.join(" ")).toMatch(/isn't in our price list/);
  });

  it("fixes a wrong provider when the model id is unambiguous", () => {
    const r = normalizeIntake(
      out([line({ providerId: "openai", modelId: "openai/gpt-oss-120b" })]),
      catalog,
      newId,
    );
    if (!r.ok) throw new Error("expected ok");
    expect(r.lines[0]).toMatchObject({ providerId: "groq", modelId: "openai/gpt-oss-120b" });
  });

  it("blanks out-of-range numbers and fills missing optional fields as inferred defaults", () => {
    const r = normalizeIntake(
      out([
        line({
          requestsPerMonth: -5,
          outputTokensPerRequest: 1e12,
          repeatedPrefixPercent: 140,
          batchEligiblePercent: null,
          taskType: null,
          qualityRequirement: null,
          inferredFields: [],
        }),
      ]),
      catalog,
      newId,
    );
    if (!r.ok) throw new Error("expected ok");
    const [l] = r.lines;
    expect(l).toMatchObject({
      requestsPerMonth: "",
      outputTokensPerRequest: "",
      repeatedPrefixPercent: "0",
      batchEligiblePercent: "0",
      taskType: "chat",
      qualityRequirement: "good_enough",
    });
    expect(l!.fieldOrigins).toMatchObject({
      taskType: "inferred",
      qualityRequirement: "inferred",
      repeatedPrefixPercent: "inferred",
      batchEligiblePercent: "inferred",
    });
    expect(l!.fieldOrigins?.requestsPerMonth).toBeUndefined();
    expect(l!.aiNotes.length).toBeGreaterThanOrEqual(3);
  });

  it("caps the number of lines and says so", () => {
    const many = Array.from({ length: 25 }, (_, i) => line({ label: `W${i}` }));
    const r = normalizeIntake(out(many), catalog, newId);
    if (!r.ok) throw new Error("expected ok");
    expect(r.lines).toHaveLength(20);
    expect(r.unmatched).toMatch(/first 20/);
  });
});
