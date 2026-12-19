import { describe, expect, it } from "vitest";
import { catalog } from "@/lib/catalog";
import { parseTiers, tierLookup, tierPlacements } from "@/lib/catalog/tiers";

const placement = {
  providerId: "openai",
  modelId: "gpt-6.3-astra",
  taskType: "chat",
  tier: "frontier",
  evidence: [{ url: "https://example.com/board", type: "leaderboard", detail: "rank 1" }],
  checkedAt: "2026-12-19",
  judgmentNote: "test",
};

describe("model tier placements", () => {
  it("loads the committed tiers, each with at least one evidence link", () => {
    expect(tierPlacements.length).toBeGreaterThan(0);
    for (const t of tierPlacements) {
      expect(t.evidence.length, `${t.modelId}/${t.taskType}`).toBeGreaterThan(0);
      for (const e of t.evidence) expect(e.url).toMatch(/^https:\/\//);
    }
  });

  it("rates every provider's flagship model for chat", () => {
    for (const p of catalog.providers) {
      const flagship = p.models.find((m) => m.sizeClass === "flagship")!;
      expect(tierLookup(p.id, flagship.modelId, "chat"), p.id).not.toBeNull();
    }
  });

  it("returns null for a model with no placement", () => {
    expect(tierLookup("mistral", "ministral-3b-2512", "chat")).toBeNull();
  });

  it("rejects placements for models missing from the pricing catalog", () => {
    const raw = { checkedAt: "2026-12-19", placements: [{ ...placement, modelId: "nope" }] };
    expect(() => parseTiers(raw, catalog)).toThrow(/unknown model/);
  });

  it("rejects duplicate placements and placements without evidence", () => {
    expect(() =>
      parseTiers({ checkedAt: "2026-12-19", placements: [placement, placement] }, catalog),
    ).toThrow(/Duplicate/);
    expect(() =>
      parseTiers(
        { checkedAt: "2026-12-19", placements: [{ ...placement, evidence: [] }] },
        catalog,
      ),
    ).toThrow();
  });
});
