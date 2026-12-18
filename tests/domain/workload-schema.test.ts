import { describe, expect, it } from "vitest";
import { WorkloadLineSchema, WorkloadSchema, type WorkloadLine } from "@/lib/domain/workload";

const validLine: WorkloadLine = {
  id: "line-1",
  label: "Support bot",
  providerId: "openai",
  modelId: "example-model",
  requestsPerMonth: 40_000,
  inputTokensPerRequest: 3_000,
  outputTokensPerRequest: 400,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPercent: 70,
  batchEligiblePercent: 0,
};

describe("WorkloadLineSchema", () => {
  it("accepts a complete, valid line", () => {
    expect(WorkloadLineSchema.safeParse(validLine).success).toBe(true);
  });

  it("rejects zero or fractional request counts", () => {
    expect(WorkloadLineSchema.safeParse({ ...validLine, requestsPerMonth: 0 }).success).toBe(false);
    expect(WorkloadLineSchema.safeParse({ ...validLine, requestsPerMonth: 1.5 }).success).toBe(
      false,
    );
  });

  it("rejects percentages outside 0–100", () => {
    expect(WorkloadLineSchema.safeParse({ ...validLine, repeatedPrefixPercent: 101 }).success).toBe(
      false,
    );
    expect(WorkloadLineSchema.safeParse({ ...validLine, batchEligiblePercent: -1 }).success).toBe(
      false,
    );
  });

  it("rejects unknown task types and quality requirements", () => {
    expect(WorkloadLineSchema.safeParse({ ...validLine, taskType: "poetry" }).success).toBe(false);
    expect(WorkloadLineSchema.safeParse({ ...validLine, qualityRequirement: "best" }).success).toBe(
      false,
    );
  });

  it("accepts field origins marking AI-inferred values", () => {
    const parsed = WorkloadLineSchema.safeParse({
      ...validLine,
      fieldOrigins: { inputTokensPerRequest: "inferred", requestsPerMonth: "user" },
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects origin markers for fields that are not tracked", () => {
    const parsed = WorkloadLineSchema.safeParse({
      ...validLine,
      fieldOrigins: { label: "inferred" },
    });
    expect(parsed.success).toBe(false);
  });
});

describe("WorkloadSchema", () => {
  it("requires at least one line", () => {
    expect(WorkloadSchema.safeParse({ lines: [] }).success).toBe(false);
  });
});
