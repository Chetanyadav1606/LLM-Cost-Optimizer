import { describe, expect, it } from "vitest";
import { parseCatalog, toCatalogSummary } from "@/lib/catalog";

// Fake fixture data: tests the loader's guards, not real prices.
const model = (modelId: string, sizeClass: string, providerId = "acme") => ({
  providerId,
  modelId,
  displayName: modelId,
  sizeClass,
  inputUsdPerMTok: "1",
  outputUsdPerMTok: "2",
  cache: { supported: false },
  batch: { supported: false },
  sourceUrl: "https://example.com/pricing",
  checkedAt: "2026-12-19",
});
const provider = { id: "acme", name: "Acme", pricingUrl: "https://example.com/pricing" };

describe("parseCatalog", () => {
  it("rejects a model filed under the wrong provider", () => {
    expect(() => parseCatalog([{ provider, models: [model("m", "small", "other")] }])).toThrow();
  });

  it("rejects duplicate model ids within a provider", () => {
    expect(() =>
      parseCatalog([{ provider, models: [model("m", "small"), model("m", "mid")] }]),
    ).toThrow(/Duplicate/);
  });

  it("summarises for the browser without prices, ordered flagship → mid → small", () => {
    const summary = toCatalogSummary(
      parseCatalog([
        { provider, models: [model("s", "small"), model("f", "flagship"), model("m", "mid")] },
      ]),
    );
    expect(summary.providers[0].models.map((m) => m.id)).toEqual(["f", "m", "s"]);
    expect(JSON.stringify(summary)).not.toContain("UsdPerMTok");
  });
});
