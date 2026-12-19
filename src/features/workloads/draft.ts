import { z } from "zod";
import { findModel, type CatalogSummary } from "@/lib/catalog/summary";
import {
  FieldOriginSchema,
  LIMITS,
  ORIGIN_TRACKED_FIELDS,
  QualityRequirementSchema,
  TaskTypeSchema,
  WorkloadLineSchema,
  type OriginTrackedField,
  type WorkloadLine,
} from "@/lib/domain/workload";
import { parseQuantity } from "@/lib/parse-quantity";

/**
 * Draft = what the user is typing. Numeric fields are kept as raw strings so
 * half-typed values ("40,0", "") survive re-renders and reloads; they are only
 * converted to a validated WorkloadLine on submit.
 */
export const DraftLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().max(LIMITS.maxLabelLength),
  providerId: z.string().max(64),
  modelId: z.string().max(128),
  requestsPerMonth: z.string().max(32),
  inputTokensPerRequest: z.string().max(32),
  outputTokensPerRequest: z.string().max(32),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPercent: z.string().max(8),
  batchEligiblePercent: z.string().max(8),
  fieldOrigins: z.partialRecord(z.enum(ORIGIN_TRACKED_FIELDS), FieldOriginSchema).optional(),
  /** Short notes from the AI reader about what it assumed for this line. */
  aiNotes: z.array(z.string().max(300)).max(10).optional(),
});
export type DraftLine = z.infer<typeof DraftLineSchema>;

export const DRAFT_VERSION = 1;
export const DraftSchema = z.object({
  version: z.literal(DRAFT_VERSION),
  lines: z.array(DraftLineSchema).min(1).max(LIMITS.maxLines),
});
export type Draft = z.infer<typeof DraftSchema>;

export type DraftField = Exclude<keyof DraftLine, "id" | "fieldOrigins">;

export function createEmptyLine(id: string): DraftLine {
  return {
    id,
    label: "",
    providerId: "",
    modelId: "",
    requestsPerMonth: "",
    inputTokensPerRequest: "",
    outputTokensPerRequest: "",
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPercent: "0",
    batchEligiblePercent: "0",
  };
}

export function createInitialDraft(newId: () => string): Draft {
  return { version: DRAFT_VERSION, lines: [createEmptyLine(newId())] };
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

export type DraftAction =
  | { type: "add"; id: string }
  | { type: "update"; id: string; field: DraftField; value: string }
  | { type: "duplicate"; id: string; newId: string }
  | { type: "remove"; id: string }
  | { type: "replace"; draft: Draft }
  | { type: "addProposed"; lines: DraftLine[] };

/** A line the user hasn't touched yet (defaults only). */
export function isBlankLine(l: DraftLine): boolean {
  return (
    !l.label.trim() &&
    !l.providerId &&
    !l.modelId &&
    !l.requestsPerMonth.trim() &&
    !l.inputTokensPerRequest.trim() &&
    !l.outputTokensPerRequest.trim()
  );
}

function isOriginTracked(field: DraftField): field is OriginTrackedField {
  return (ORIGIN_TRACKED_FIELDS as readonly string[]).includes(field);
}

function updateLine(line: DraftLine, field: DraftField, value: string): DraftLine {
  const next: DraftLine = { ...line, [field]: value } as DraftLine;
  // Changing provider invalidates the chosen model.
  if (field === "providerId" && value !== line.providerId) next.modelId = "";
  // Once the user edits an AI-inferred value, it is theirs.
  if (isOriginTracked(field) && line.fieldOrigins?.[field] === "inferred") {
    next.fieldOrigins = { ...line.fieldOrigins, [field]: "user" };
  }
  return next;
}

export function draftReducer(draft: Draft, action: DraftAction): Draft {
  switch (action.type) {
    case "add":
      if (draft.lines.length >= LIMITS.maxLines) return draft;
      return { ...draft, lines: [...draft.lines, createEmptyLine(action.id)] };
    case "update":
      return {
        ...draft,
        lines: draft.lines.map((l) =>
          l.id === action.id ? updateLine(l, action.field, action.value) : l,
        ),
      };
    case "duplicate": {
      if (draft.lines.length >= LIMITS.maxLines) return draft;
      const index = draft.lines.findIndex((l) => l.id === action.id);
      if (index === -1) return draft;
      const source = draft.lines[index];
      const copy: DraftLine = {
        ...source,
        id: action.newId,
        label: source.label ? `${source.label} (copy)`.slice(0, LIMITS.maxLabelLength) : "",
      };
      const lines = [...draft.lines];
      lines.splice(index + 1, 0, copy);
      return { ...draft, lines };
    }
    case "remove":
      // Always keep at least one line so the form never becomes empty.
      if (draft.lines.length <= 1) return draft;
      return { ...draft, lines: draft.lines.filter((l) => l.id !== action.id) };
    case "replace":
      return action.draft;
    case "addProposed": {
      // Keep lines the user has started; drop untouched blank ones.
      const kept = draft.lines.filter((l) => !isBlankLine(l));
      const lines = [...kept, ...action.lines].slice(0, LIMITS.maxLines);
      return lines.length ? { ...draft, lines } : draft;
    }
  }
}

// ---------------------------------------------------------------------------
// Validation: draft -> WorkloadLine
// ---------------------------------------------------------------------------

export type LineErrors = Partial<Record<DraftField, string>>;
export type LineValidation = { ok: true; line: WorkloadLine } | { ok: false; errors: LineErrors };

const NUMERIC_FIELDS = [
  "requestsPerMonth",
  "inputTokensPerRequest",
  "outputTokensPerRequest",
  "repeatedPrefixPercent",
  "batchEligiblePercent",
] as const;

const MESSAGES: Record<(typeof NUMERIC_FIELDS)[number], string> = {
  requestsPerMonth: "Enter a whole number of requests per month (at least 1).",
  inputTokensPerRequest: "Enter a whole number of tokens (0 or more).",
  outputTokensPerRequest: "Enter a whole number of tokens (0 or more).",
  repeatedPrefixPercent: "Enter a percentage from 0 to 100.",
  batchEligiblePercent: "Enter a percentage from 0 to 100.",
};

export function validateDraftLine(line: DraftLine, catalog: CatalogSummary): LineValidation {
  const errors: LineErrors = {};

  if (!line.providerId) errors.providerId = "Choose a provider.";
  else if (!catalog.providers.some((p) => p.id === line.providerId))
    errors.providerId = "This provider is no longer in our catalog. Choose another.";

  if (!errors.providerId) {
    if (!line.modelId) errors.modelId = "Choose a model.";
    else if (!findModel(catalog, line.providerId, line.modelId))
      errors.modelId = "This model is no longer in our catalog. Choose another.";
  }

  const numbers: Partial<Record<(typeof NUMERIC_FIELDS)[number], number>> = {};
  for (const field of NUMERIC_FIELDS) {
    const value = parseQuantity(line[field]);
    if (value === null) errors[field] = MESSAGES[field];
    else numbers[field] = value;
  }

  const candidate = {
    id: line.id,
    label: line.label,
    providerId: line.providerId,
    modelId: line.modelId,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    fieldOrigins: line.fieldOrigins,
    ...numbers,
  };
  const parsed = WorkloadLineSchema.safeParse(candidate);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && field in MESSAGES && !errors[field as DraftField]) {
        errors[field as DraftField] = MESSAGES[field as keyof typeof MESSAGES];
      }
    }
  }

  if (Object.keys(errors).length > 0 || !parsed.success) {
    return {
      ok: false,
      errors: Object.keys(errors).length ? errors : { label: "Check this line." },
    };
  }
  return { ok: true, line: parsed.data };
}

/** Restore a draft from untrusted storage; anything invalid becomes null. */
export function parseStoredDraft(raw: string | null): Draft | null {
  if (!raw) return null;
  try {
    const parsed = DraftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
