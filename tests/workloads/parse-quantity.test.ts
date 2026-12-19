import { describe, expect, it } from "vitest";
import { parseQuantity } from "@/lib/parse-quantity";

describe("parseQuantity", () => {
  it.each([
    ["40000", 40_000],
    ["40,000", 40_000],
    ["2_000", 2_000],
    ["40k", 40_000],
    ["1.2M", 1_200_000],
    [" 3b ", 3_000_000_000],
    ["0", 0],
    ["12.5", 12.5],
  ])("parses %j as %d", (raw, expected) => {
    expect(parseQuantity(raw)).toBe(expected);
  });

  it.each(["", "   ", "abc", "-5", "1e3", "4k2", "1..2"])("rejects %j", (raw) => {
    expect(parseQuantity(raw)).toBeNull();
  });
});
