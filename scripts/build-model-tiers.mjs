// Generates data/model-tiers.json and MODEL_TIERS.md from data/benchmarks.json.
//
// The tier rules below are the single source of truth for which model counts as
// "frontier", "strong" or "basic" for each task type. They are deliberately
// simple thresholds on public benchmark numbers so a reader can check every
// placement by hand. A model with no qualifying evidence for a task is left
// unrated: the engine never recommends an unrated model.
//
// Run: npm run docs:tiers

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const bench = JSON.parse(readFileSync(join(root, "data/benchmarks.json"), "utf8"));
const pricingFiles = ["openai", "anthropic", "google", "mistral", "deepseek", "groq"];
const pricing = pricingFiles.map((f) =>
  JSON.parse(readFileSync(join(root, `data/pricing/${f}.json`), "utf8")),
);

const M = {
  ii: "AA Intelligence Index v5.1",
  tb41: "Terminal-Bench 4.1",
  tb21: "Terminal-Bench 2.1",
  fc: "FrontierCode-AA 2.0",
  nh: "AA-Omniscience v1.1 Non-Hallucination Rate",
  ab: "AutomationBench-AA",
  arena: "Arena text Elo (overall)",
  arenaIf: "Arena text Elo (Instruction Following category)",
  gdp: "GDPval-AA v2.1 (Elo)",
  sci: "SciCode",
  lcr: "AA-LCR v1.1",
  tau3: "𝜏³-Banking",
  tau2: "𝜏²-Bench Telecom",
  gpqa: "GPQA Diamond",
  ifb: "IFBench",
  lcb: "LiveCodeBench",
};

const sourceType = (sourceId) =>
  sourceId === "artificial-analysis"
    ? "benchmark"
    : sourceId.startsWith("lmarena")
      ? "leaderboard"
      : "provider_docs";

function num(v) {
  if (typeof v === "number") return v;
  const n = Number.parseFloat(String(v).replace(/[%,]/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** Score accessor for one model. Returns null when the metric is missing. */
function scorer(model) {
  const byMetric = new Map();
  for (const s of model.scores) {
    const value = num(s.value);
    if (value !== null && !byMetric.has(s.metric))
      byMetric.set(s.metric, { ...s, raw: s.value, value });
  }
  const get = (key) => byMetric.get(M[key] ?? key) ?? null;
  const provider = (re) =>
    model.scores.find((s) => s.sourceId.startsWith("provider") && re.test(s.metric)) ?? null;
  return { get, provider };
}

/**
 * A condition is [key, op, threshold]. A rule passes when every condition in
 * one of its alternatives passes. The scores that satisfied the winning
 * alternative become the placement's evidence.
 */
function check(get, alternatives) {
  for (const alt of alternatives) {
    const hits = [];
    let ok = true;
    for (const [key, op, threshold] of alt) {
      const s = get(key);
      if (op === "missing") {
        if (s) ok = false;
        continue;
      }
      if (!s) {
        ok = false;
        break;
      }
      const v = op === "rank<=" ? s.rank : s.value;
      const pass =
        v !== null && (op === ">=" ? v >= threshold : op === ">" ? v > threshold : v <= threshold);
      if (!pass) {
        ok = false;
        break;
      }
      hits.push(s);
    }
    if (ok && hits.length) return hits;
  }
  return null;
}

// Each task: ordered tiers, each a list of alternatives (OR of ANDs).
const RULES = {
  code: {
    frontier: [
      [
        ["fc", ">=", 40],
        ["tb41", ">=", 55],
      ],
    ],
    strong: [[["fc", ">=", 25]], [["tb41", ">=", 45]], [["tb21", ">=", 75]]],
    basic: [[["lcb", ">=", 70]], [["fc", ">", 0]], [["sci", ">=", 35]]],
    basicProvider: /SWE-Bench|FrontierCode|Terminal-?bench/i,
    text: {
      frontier: "FrontierCode-AA 2.0 ≥ 40 and Terminal-Bench 4.1 ≥ 55",
      strong: "FrontierCode-AA 2.0 ≥ 25, or Terminal-Bench 4.1 ≥ 45, or Terminal-Bench 2.1 ≥ 75",
      basic:
        "LiveCodeBench ≥ 70, FrontierCode-AA 2.0 > 0, SciCode ≥ 35, or a provider-published coding benchmark",
    },
  },
  agentic: {
    frontier: [
      [
        ["ab", ">=", 75],
        ["tb41", ">=", 55],
      ],
    ],
    strong: [[["ab", ">=", 60]], [["tb41", ">=", 50]], [["tau3", ">=", 35]], [["tb21", ">=", 75]]],
    basic: [[["ab", ">=", 30]], [["tau2", ">=", 50]]],
    text: {
      frontier: "AutomationBench-AA ≥ 75 and Terminal-Bench 4.1 ≥ 55",
      strong:
        "AutomationBench-AA ≥ 60, or Terminal-Bench 4.1 ≥ 50, or τ³-Banking ≥ 35, or Terminal-Bench 2.1 ≥ 75",
      basic: "AutomationBench-AA ≥ 30, or τ²-Bench Telecom ≥ 50",
    },
  },
  chat: {
    frontier: [
      [
        ["arena", ">=", 1500],
        ["arena", "rank<=", 10],
      ],
      [["ii", ">=", 55]],
    ],
    strong: [[["ii", ">=", 35]], [["arena", ">=", 1430]]],
    basic: [[["ii", ">=", 20]], [["gpqa", ">=", 70]], [["ifb", ">=", 45]], [["gdp", ">=", 1400]]],
    text: {
      frontier: "Arena text Elo ≥ 1500 and in the top 10, or AA Intelligence Index ≥ 55",
      strong: "AA Intelligence Index ≥ 35, or Arena text Elo ≥ 1430",
      basic:
        "AA Intelligence Index ≥ 20, or GPQA Diamond ≥ 70, or IFBench ≥ 45, or GDPval-AA ≥ 1400",
    },
  },
  classification: {
    frontier: [[["arenaIf", "rank<=", 10]], [["ii", ">=", 50]]],
    strong: [[["ii", ">=", 30]], [["ifb", ">=", 60]], [["gpqa", ">=", 80]]],
    basic: [[["ifb", ">=", 45]], [["ii", ">=", 20]], [["gpqa", ">=", 70]]],
    text: {
      frontier: "Arena Instruction Following rank ≤ 10, or AA Intelligence Index ≥ 50",
      strong: "AA Intelligence Index ≥ 30, or IFBench ≥ 60, or GPQA Diamond ≥ 80",
      basic: "IFBench ≥ 45, or AA Intelligence Index ≥ 20, or GPQA Diamond ≥ 70",
    },
  },
};
const grounded = {
  frontier: [
    [
      ["lcr", ">=", 82],
      ["nh", ">=", 40],
      ["ii", ">=", 45],
    ],
    [
      ["lcr", "missing"],
      ["ii", ">=", 55],
      ["nh", ">=", 80],
    ],
  ],
  strong: [
    [
      ["lcr", ">=", 75],
      ["nh", ">=", 40],
    ],
    [
      ["ii", ">=", 45],
      ["nh", ">=", 40],
    ],
    [["ii", ">=", 55]],
    [
      ["nh", ">=", 70],
      ["ii", ">=", 20],
    ],
    [
      ["nh", ">=", 70],
      ["lcr", ">=", 45],
    ],
  ],
  basic: [[["lcr", ">=", 45]], [["nh", ">=", 60]], [["ii", ">=", 30]]],
  text: {
    frontier:
      "AA-LCR ≥ 82 and non-hallucination ≥ 40 and AA Intelligence Index ≥ 45; or, with no AA-LCR score, Intelligence Index ≥ 55 and non-hallucination ≥ 80",
    strong:
      "AA-LCR ≥ 75 with non-hallucination ≥ 40; or AA Intelligence Index ≥ 45 with non-hallucination ≥ 40; or Intelligence Index ≥ 55; or non-hallucination ≥ 70 with Intelligence Index ≥ 20 or AA-LCR ≥ 45",
    basic: "AA-LCR ≥ 45, or non-hallucination ≥ 60, or AA Intelligence Index ≥ 30",
  },
};
RULES.summarization = grounded;
RULES.rag = grounded;

const TASKS = ["chat", "classification", "summarization", "code", "rag", "agentic"];
const TIERS = ["frontier", "strong", "basic"];

function fmt(s) {
  const raw = s.raw ?? s.value;
  return `${s.metric}: ${raw}${s.rank ? ` (rank ${s.rank})` : ""}`;
}

const known = new Map();
for (const p of pricing)
  for (const m of p.models) known.set(`${p.provider.id}/${m.modelId}`, { p, m });

const placements = [];
const unrated = [];
for (const model of bench.models) {
  const key = `${model.providerId}/${model.modelId}`;
  if (!known.has(key)) throw new Error(`benchmarks.json references unknown model ${key}`);
  const { get, provider } = scorer(model);
  for (const task of TASKS) {
    const rules = RULES[task];
    let placed = null;
    for (const tier of TIERS) {
      const hits = check(get, rules[tier]);
      if (hits) {
        placed = { tier, hits };
        break;
      }
    }
    if (!placed && rules.basicProvider) {
      const s = provider(rules.basicProvider);
      if (s) placed = { tier: "basic", hits: [{ ...s, raw: s.value }] };
    }
    if (!placed) {
      unrated.push({ key, task });
      continue;
    }
    placements.push({
      providerId: model.providerId,
      modelId: model.modelId,
      taskType: task,
      tier: placed.tier,
      evidence: placed.hits.map((s) => ({
        url: s.url,
        type: sourceType(s.sourceId),
        detail: fmt(s),
      })),
      checkedAt: bench.checkedAt,
      judgmentNote: `Rule: ${rules.text[placed.tier]}.`,
    });
  }
}

writeFileSync(
  join(root, "data/model-tiers.json"),
  JSON.stringify({ checkedAt: bench.checkedAt, placements }, null, 2) + "\n",
);

// ---- MODEL_TIERS.md -------------------------------------------------------
const label = { frontier: "Frontier", strong: "Strong", basic: "Basic" };
const taskLabel = {
  chat: "Chat",
  classification: "Classification",
  summarization: "Summarization",
  code: "Code",
  rag: "RAG",
  agentic: "Agentic",
};
const lookup = new Map(placements.map((p) => [`${p.providerId}/${p.modelId}/${p.taskType}`, p]));
const lines = [];
lines.push("# Model quality tiers", "");
lines.push(
  "<!-- Generated by scripts/build-model-tiers.mjs from data/benchmarks.json. Do not edit by hand. -->",
  "",
);
lines.push(
  `Evidence checked: ${bench.checkedAt}. TokenWise uses these tiers to decide which cheaper models are acceptable replacements. A workload marked **Frontier quality** may only move to a Frontier model; **Good enough** accepts Frontier or Strong; **Cheapest that works** accepts any rated model. A model with no qualifying public evidence for a task is **unrated** and is never recommended for it.`,
  "",
);
lines.push("## Placements", "");
lines.push(`| Model | Provider | ${TASKS.map((t) => taskLabel[t]).join(" | ")} |`);
lines.push(`|---|---|${TASKS.map(() => "---").join("|")}|`);
for (const model of bench.models) {
  const key = `${model.providerId}/${model.modelId}`;
  const name = known.get(key).m.displayName;
  const cells = TASKS.map((t) => {
    const p = lookup.get(`${key}/${t}`);
    return p ? label[p.tier] : "unrated";
  });
  lines.push(`| ${name} | ${known.get(key).p.provider.name} | ${cells.join(" | ")} |`);
}
lines.push("", "## Rules", "");
lines.push(
  "Each task uses fixed thresholds on public numbers. The first tier whose rule passes wins.",
  "",
);
for (const t of ["chat", "classification", "code", "agentic"]) {
  lines.push(`### ${taskLabel[t]}`, "");
  for (const tier of TIERS) lines.push(`- **${label[tier]}:** ${RULES[t].text[tier]}.`);
  lines.push("");
}
lines.push("### Summarization and RAG", "");
for (const tier of TIERS) lines.push(`- **${label[tier]}:** ${grounded.text[tier]}.`);
lines.push("");
lines.push("## Sources", "");
for (const s of bench.sources) {
  const status = s.loaded ? "used" : "could not be loaded on the check date, not used";
  lines.push(
    `- **${s.name}**${s.url ? ` — <${s.url}>` : ""} (${status}). ${s.measures ?? ""}`.trimEnd(),
  );
}
lines.push("", "## Known limits", "");
lines.push(
  "- Artificial Analysis scores are measured at each model's maximum reasoning effort, not the API default. A model run at default effort may score lower than its tier suggests.",
  "- No dedicated grounding benchmark could be loaded (FACTS Grounding failed). Summarization and RAG use long-context reasoning (AA-LCR) and AA-Omniscience non-hallucination as proxies.",
  "- SWE-bench and the public Terminal-Bench leaderboard could not be loaded. Coding uses Artificial Analysis' runs of FrontierCode and Terminal-Bench instead.",
  "- Provider-published numbers are self-reported and only ever place a model in the Basic tier.",
  "- Tiers are a coarse judgment from public benchmarks, not a guarantee for any specific workload. TokenWise says so next to every recommendation.",
  "",
);
lines.push("## Placement evidence", "");
for (const p of placements) {
  const name = known.get(`${p.providerId}/${p.modelId}`).m.displayName;
  lines.push(
    `- **${name} — ${taskLabel[p.taskType]}: ${label[p.tier]}.** ${p.evidence.map((e) => `[${e.detail}](${e.url})`).join("; ")}`,
  );
}
if (unrated.length) {
  lines.push("", "## Unrated", "");
  for (const u of unrated) {
    const name = known.get(u.key).m.displayName;
    lines.push(`- ${name} — ${taskLabel[u.task]}: no public evidence met the Basic rule.`);
  }
}
writeFileSync(join(root, "MODEL_TIERS.md"), lines.join("\n") + "\n");

console.log(`${placements.length} placements, ${unrated.length} unrated`);
