import { describe, expect, it } from "vitest";
import { PricingRecordSchema } from "@/lib/domain/catalog";

// Clearly fake values: these tests check the schema shape, not real prices.
const record = {
  providerId: "example",
  modelId: "example-small",
  displayName: "Example Small",
  sizeClass: "small",
  inputUsdPerMTok: "0.10",
  outputUsdPerMTok: "0.40",
  cache: {
    supported: true,
    writeUsdPerMTok: null,
    readUsdPerMTok: "0.025",
    minPrefixTokens: 1024,
    sourceUrl: "https://example.com/caching",
  },
  batch: { supported: false },
  sourceUrl: "https://example.com/pricing",
  checkedAt: "2026-12-19",
};

describe("PricingRecordSchema", () => {
  it("accepts a record with a source URL and checked date", () => {
    expect(PricingRecordSchema.safeParse(record).success).toBe(true);
  });

  it("rejects prices that are not decimal strings (no floats or negatives)", () => {
    expect(PricingRecordSchema.safeParse({ ...record, inputUsdPerMTok: 0.1 }).success).toBe(false);
    expect(PricingRecordSchema.safeParse({ ...record, inputUsdPerMTok: "-1" }).success).toBe(false);
  });

  it("rejects a record without a valid source URL or checked date", () => {
    expect(PricingRecordSchema.safeParse({ ...record, sourceUrl: "not a url" }).success).toBe(
      false,
    );
    expect(PricingRecordSchema.safeParse({ ...record, checkedAt: "19/12/2026" }).success).toBe(
      false,
    );
  });

  it("requires cache read pricing when caching is marked supported", () => {
    const bad = { ...record, cache: { supported: true, minPrefixTokens: 1024 } };
    expect(PricingRecordSchema.safeParse(bad).success).toBe(false);
  });
});
