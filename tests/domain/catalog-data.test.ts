import { describe, expect, it } from "vitest";
import { catalog } from "@/lib/catalog";

/** Guards on the real, committed pricing data (data/pricing/*.json). */
describe("committed pricing catalog", () => {
  it("covers the six providers the brief requires", () => {
    expect(catalog.providers.map((p) => p.id).sort()).toEqual(
      ["anthropic", "deepseek", "google", "groq", "mistral", "openai"].sort(),
    );
  });

  it("has a flagship and a smallest model for every provider", () => {
    for (const p of catalog.providers) {
      const classes = new Set(p.models.map((m) => m.sizeClass));
      expect(classes, p.id).toContain("flagship");
      expect(classes, p.id).toContain("small");
    }
  });

  it("explains any provider that is missing a mid-tier model", () => {
    for (const p of catalog.providers) {
      if (!p.models.some((m) => m.sizeClass === "mid")) expect(p.notes, p.id).not.toBe("");
    }
  });

  it("cites an official source and check date for every price", () => {
    for (const p of catalog.providers) {
      for (const m of p.models) {
        expect(m.sourceUrl, m.modelId).toMatch(/^https:\/\//);
        expect(m.checkedAt, m.modelId).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        if (m.cache.supported) expect(m.cache.sourceUrl, m.modelId).toMatch(/^https:\/\//);
        if (m.batch.supported) expect(m.batch.sourceUrl, m.modelId).toMatch(/^https:\/\//);
      }
    }
  });
});
