const SUFFIXES: Record<string, number> = { k: 1e3, m: 1e6, b: 1e9 };

/**
 * Parse a human-typed quantity such as "40000", "40,000", "40k", "1.2M" or "2_000".
 * Returns null for empty or unparseable input. Does not round; callers decide
 * whether a fractional result is acceptable.
 */
export function parseQuantity(raw: string): number | null {
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/[,_\s]/g, "");
  if (s === "") return null;
  const match = /^(\d+(?:\.\d+)?|\.\d+)([kmb])?$/.exec(s);
  if (!match) return null;
  const base = Number(match[1]);
  const multiplier = match[2] ? SUFFIXES[match[2]] : 1;
  // Round away binary noise from e.g. 1.2 * 1e6 = 1199999.9999999998.
  const value = Math.round(base * multiplier * 1e6) / 1e6;
  return Number.isFinite(value) ? value : null;
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("en-US");

/** "40000" -> "40K"; used for helper text under inputs. */
export function formatCompact(n: number): string {
  return compact.format(n);
}

export function formatInteger(n: number): string {
  return full.format(Math.round(n));
}
