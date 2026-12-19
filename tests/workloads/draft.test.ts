import { describe, expect, it } from "vitest";
import {
  createEmptyLine,
  createInitialDraft,
  draftReducer,
  validateDraftLine,
  type Draft,
  type DraftLine,
} from "@/features/workloads/draft";
import type { CatalogSummary } from "@/lib/catalog/summary";
import { LIMITS } from "@/lib/domain/workload";

const catalog: CatalogSummary = {
  providers: [
    {
      id: "acme",
      name: "Acme AI",
      models: [{ id: "acme-large", displayName: "Acme Large", sizeClass: "flagship" }],
    },
  ],
};

const filledLine: DraftLine = {
  ...createEmptyLine("a"),
  label: "Support bot",
  providerId: "acme",
  modelId: "acme-large",
  requestsPerMonth: "40k",
  inputTokensPerRequest: "3,000",
  outputTokensPerRequest: "400",
  repeatedPrefixPercent: "70",
  batchEligiblePercent: "0",
};

const draftOf = (...lines: DraftLine[]): Draft => ({ version: 1, lines });

describe("draftReducer", () => {
  it("adds, duplicates (right after the source) and removes lines", () => {
    let draft = draftOf(filledLine);
    draft = draftReducer(draft, { type: "add", id: "b" });
    draft = draftReducer(draft, { type: "duplicate", id: "a", newId: "a2" });
    expect(draft.lines.map((l) => l.id)).toEqual(["a", "a2", "b"]);
    expect(draft.lines[1]).toMatchObject({ label: "Support bot (copy)", modelId: "acme-large" });

    draft = draftReducer(draft, { type: "remove", id: "a" });
    expect(draft.lines.map((l) => l.id)).toEqual(["a2", "b"]);
  });

  it("never removes the last remaining line", () => {
    const draft = createInitialDraft(() => "only");
    expect(draftReducer(draft, { type: "remove", id: "only" })).toBe(draft);
  });

  it(`caps the workload at ${LIMITS.maxLines} lines`, () => {
    const full = draftOf(
      ...Array.from({ length: LIMITS.maxLines }, (_, i) => createEmptyLine(`l${i}`)),
    );
    expect(draftReducer(full, { type: "add", id: "extra" })).toBe(full);
    expect(draftReducer(full, { type: "duplicate", id: "l0", newId: "extra" })).toBe(full);
  });

  it("clears the model when the provider changes", () => {
    const draft = draftReducer(draftOf(filledLine), {
      type: "update",
      id: "a",
      field: "providerId",
      value: "other",
    });
    expect(draft.lines[0].modelId).toBe("");
  });

  it("marks an AI-inferred field as user-confirmed once edited", () => {
    const inferred = {
      ...filledLine,
      fieldOrigins: { inputTokensPerRequest: "inferred" as const },
    };
    const draft = draftReducer(draftOf(inferred), {
      type: "update",
      id: "a",
      field: "inputTokensPerRequest",
      value: "2500",
    });
    expect(draft.lines[0].fieldOrigins?.inputTokensPerRequest).toBe("user");
  });
});

describe("validateDraftLine", () => {
  it("converts a filled draft into a typed workload line", () => {
    const result = validateDraftLine(filledLine, catalog);
    expect(result).toEqual({
      ok: true,
      line: expect.objectContaining({
        requestsPerMonth: 40_000,
        inputTokensPerRequest: 3_000,
        repeatedPrefixPercent: 70,
      }),
    });
  });

  it("reports a message for each missing or invalid field", () => {
    const result = validateDraftLine(
      { ...createEmptyLine("x"), repeatedPrefixPercent: "150" },
      catalog,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(
      [
        "providerId",
        "requestsPerMonth",
        "inputTokensPerRequest",
        "outputTokensPerRequest",
        "repeatedPrefixPercent",
      ].sort(),
    );
  });

  it("rejects fractional request counts and models missing from the catalog", () => {
    const result = validateDraftLine(
      { ...filledLine, requestsPerMonth: "10.5", modelId: "retired-model" },
      catalog,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.requestsPerMonth).toBeDefined();
    expect(result.errors.modelId).toMatch(/no longer in our catalog/);
  });
});
