// Generates PRICING_SOURCES.md from data/pricing/*.json so the document can
// never drift from the prices the engine actually uses.
// Usage: npm run docs:pricing
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const ORDER = ["openai", "anthropic", "google", "mistral", "deepseek", "groq"];
const dir = new URL("../data/pricing/", import.meta.url);
const files = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")))
  .sort((a, b) => ORDER.indexOf(a.provider.id) - ORDER.indexOf(b.provider.id));

const usd = (v) => `$${v}`;
const lines = [
  "# PRICING_SOURCES",
  "",
  "Every price the cost engine uses, with the official page it came from and the date it was checked. Generated from [`data/pricing/`](data/pricing/) by `npm run docs:pricing`; do not edit by hand.",
  "",
  "All prices are USD per 1M tokens, standard tier, shortest context tier. Rules applied where a provider's docs were incomplete (never in our favour):",
  "",
  "- No published cached-input price: caching is treated as **unsupported** for that model.",
  "- Batch + caching combination not documented: treated as **not stacking**.",
  "- A documented range (e.g. a minimum cacheable prefix of 128–1024 tokens): the **least favourable** end is used.",
  "",
];

for (const { provider, models } of files) {
  lines.push(`## ${provider.name}`, "");
  if (provider.notes) lines.push(`> ${provider.notes}`, "");
  for (const m of models) {
    lines.push(
      `- ${m.displayName} (\`${m.modelId}\`, ${m.sizeClass}): input ${usd(m.inputUsdPerMTok)} / output ${usd(m.outputUsdPerMTok)} per 1M tokens — ${m.sourceUrl} — checked ${m.checkedAt}`,
    );
    const c = m.cache;
    if (c.supported) {
      const write = c.writeUsdPerMTok ? usd(c.writeUsdPerMTok) : "no write charge";
      const min =
        c.minPrefixTokens == null
          ? "minimum prefix not documented"
          : `minimum prefix ${c.minPrefixTokens} tokens`;
      lines.push(
        `  - Prompt caching: write ${write} / read ${usd(c.readUsdPerMTok)} per 1M tokens (${min}) — ${c.sourceUrl} — checked ${m.checkedAt}`,
      );
    } else {
      lines.push(`  - Prompt caching: not applied — ${c.notes}`);
    }
    const b = m.batch;
    if (b.supported) {
      lines.push(
        `  - Batch: input ${usd(b.inputUsdPerMTok)} / output ${usd(b.outputUsdPerMTok)} per 1M tokens (${b.stacksWithCache ? "stacks with caching" : "not combined with caching"}) — ${b.sourceUrl} — checked ${m.checkedAt}`,
      );
    } else {
      lines.push(`  - Batch: not available — ${b.notes}`);
    }
  }
  lines.push("");
}

writeFileSync(new URL("../PRICING_SOURCES.md", import.meta.url), lines.join("\n"));
console.log("PRICING_SOURCES.md written");
