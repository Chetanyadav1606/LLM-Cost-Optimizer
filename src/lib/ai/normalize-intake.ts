import type { CatalogSummary } from "@/lib/catalog/summary";
import { findModel } from "@/lib/catalog/summary";
import { LIMITS, type FieldOrigin, type OriginTrackedField } from "@/lib/domain/workload";
import type { DraftLine } from "@/features/workloads/draft";
import { INTAKE_LIMITS, IntakeOutputSchema, type IntakeOutput } from "./intake-schema";

export type ProposedLine = DraftLine & { aiNotes: string[] };

export type NormalizeResult =
  | { ok: true; lines: ProposedLine[]; unmatched: string }
  | { ok: false; reason: "not_json" | "schema_mismatch" | "no_lines"; detail: string };

/**
 * Turn raw model text into editable draft lines. The model's output is
 * untrusted: it is parsed, schema-checked, matched against the catalog and
 * range-checked here. Anything doubtful is blanked or marked "inferred" so the
 * user reviews it before any cost is calculated.
 */
export function normalizeIntake(
  rawText: string,
  catalog: CatalogSummary,
  newId: () => string,
): NormalizeResult {
  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    return { ok: false, reason: "not_json", detail: "Model output was not valid JSON." };
  }
  const parsed = IntakeOutputSchema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      reason: "schema_mismatch",
      detail: parsed.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; "),
    };
  }
  if (parsed.data.lines.length === 0) {
    return { ok: false, reason: "no_lines", detail: "No workloads were found in the description." };
  }

  const lines = parsed.data.lines
    .slice(0, INTAKE_LIMITS.maxLines)
    .map((line, i) => normalizeLine(line, i, catalog, newId()));
  let unmatched = parsed.data.unmatched.trim().slice(0, 500);
  if (parsed.data.lines.length > INTAKE_LIMITS.maxLines) {
    unmatched = `${unmatched} Only the first ${INTAKE_LIMITS.maxLines} workloads were kept.`.trim();
  }
  return { ok: true, lines, unmatched };
}

type RawLine = IntakeOutput["lines"][number];

function intOrBlank(
  value: number | null,
  min: number,
  max: number,
  field: string,
  notes: string[],
): string {
  if (value === null) return "";
  if (!Number.isFinite(value) || value < min || value > max) {
    notes.push(`The ${field} value (${value}) was out of range, so it was left blank.`);
    return "";
  }
  return String(Math.round(value));
}

function normalizeLine(
  raw: RawLine,
  index: number,
  catalog: CatalogSummary,
  id: string,
): ProposedLine {
  const notes: string[] = [];
  if (raw.notes.trim()) notes.push(raw.notes.trim().slice(0, 300));
  const inferred = new Set<OriginTrackedField>(raw.inferredFields);
  const origins: Partial<Record<OriginTrackedField, FieldOrigin>> = {};

  // Model: must exist in the catalog, otherwise the user picks it.
  let providerId = "";
  let modelId = "";
  if (raw.providerId && raw.modelId && findModel(catalog, raw.providerId, raw.modelId)) {
    providerId = raw.providerId;
    modelId = raw.modelId;
  } else if (raw.modelId) {
    const owner = catalog.providers.find((p) => p.models.some((m) => m.id === raw.modelId));
    if (owner) {
      providerId = owner.id;
      modelId = raw.modelId;
    } else {
      notes.push(`"${raw.modelId.slice(0, 60)}" isn't in our price list; please pick a model.`);
      if (raw.providerId && catalog.providers.some((p) => p.id === raw.providerId)) {
        providerId = raw.providerId;
      }
    }
  } else if (raw.providerId && catalog.providers.some((p) => p.id === raw.providerId)) {
    providerId = raw.providerId;
  }

  const requests = intOrBlank(
    raw.requestsPerMonth,
    1,
    LIMITS.maxRequestsPerMonth,
    "requests per month",
    notes,
  );
  const input = intOrBlank(
    raw.inputTokensPerRequest,
    0,
    LIMITS.maxTokensPerRequest,
    "input tokens",
    notes,
  );
  const output = intOrBlank(
    raw.outputTokensPerRequest,
    0,
    LIMITS.maxTokensPerRequest,
    "output tokens",
    notes,
  );
  const prefix = intOrBlank(raw.repeatedPrefixPercent, 0, 100, "repeated-prefix share", notes);
  const batch = intOrBlank(raw.batchEligiblePercent, 0, 100, "batch share", notes);

  const line: ProposedLine = {
    id,
    label: (raw.label.trim() || `Workload ${index + 1}`).slice(0, LIMITS.maxLabelLength),
    providerId,
    modelId,
    requestsPerMonth: requests,
    inputTokensPerRequest: input,
    outputTokensPerRequest: output,
    taskType: raw.taskType ?? "chat",
    qualityRequirement: raw.qualityRequirement ?? "good_enough",
    repeatedPrefixPercent: prefix || "0",
    batchEligiblePercent: batch || "0",
    aiNotes: notes,
  };

  // Defaults we filled in ourselves count as inferred too.
  if (raw.taskType === null) inferred.add("taskType");
  if (raw.qualityRequirement === null) inferred.add("qualityRequirement");
  if (prefix === "") inferred.add("repeatedPrefixPercent");
  if (batch === "") inferred.add("batchEligiblePercent");

  const filled: Record<OriginTrackedField, boolean> = {
    providerId: providerId !== "",
    modelId: modelId !== "",
    requestsPerMonth: requests !== "",
    inputTokensPerRequest: input !== "",
    outputTokensPerRequest: output !== "",
    taskType: true,
    qualityRequirement: true,
    repeatedPrefixPercent: true,
    batchEligiblePercent: true,
  };
  for (const field of Object.keys(filled) as OriginTrackedField[]) {
    if (filled[field]) origins[field] = inferred.has(field) ? "inferred" : "user";
  }
  line.fieldOrigins = origins;
  return line;
}
