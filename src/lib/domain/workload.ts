import { z } from "zod";

// Our CSP forbids eval; without this Zod probes `new Function` and the browser
// reports a CSP violation (caught by Zod, but still flagged).
z.config({ jitless: true });

/**
 * Workload domain model.
 *
 * A workload is one or more lines; each line is one task running on one
 * current model. These schemas are the single source of truth for the
 * manual form, the API boundary, and validation of LLM intake output.
 */

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarization",
  "code",
  "rag",
  "agentic",
] as const;
export const TaskTypeSchema = z.enum(TASK_TYPES);
export type TaskType = z.infer<typeof TaskTypeSchema>;

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / assistant",
  classification: "Classification / extraction",
  summarization: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_REQUIREMENTS = ["frontier", "good_enough", "cheapest"] as const;
export const QualityRequirementSchema = z.enum(QUALITY_REQUIREMENTS);
export type QualityRequirement = z.infer<typeof QualityRequirementSchema>;

export const QUALITY_REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

/** Upper bounds keep inputs physically plausible and arithmetic bounded. */
export const LIMITS = {
  maxLines: 20,
  maxRequestsPerMonth: 10_000_000_000,
  maxTokensPerRequest: 2_000_000,
  maxLabelLength: 80,
} as const;

/** Fields whose value can come from the user or be inferred by AI intake. */
export const ORIGIN_TRACKED_FIELDS = [
  "providerId",
  "modelId",
  "requestsPerMonth",
  "inputTokensPerRequest",
  "outputTokensPerRequest",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPercent",
  "batchEligiblePercent",
] as const;
export type OriginTrackedField = (typeof ORIGIN_TRACKED_FIELDS)[number];

export const FieldOriginSchema = z.enum(["user", "inferred"]);
export type FieldOrigin = z.infer<typeof FieldOriginSchema>;

const percent = z.number().min(0).max(100);

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().max(LIMITS.maxLabelLength).default(""),
  providerId: z.string().min(1).max(64),
  modelId: z.string().min(1).max(128),
  requestsPerMonth: z.number().int().positive().max(LIMITS.maxRequestsPerMonth),
  inputTokensPerRequest: z.number().int().nonnegative().max(LIMITS.maxTokensPerRequest),
  outputTokensPerRequest: z.number().int().nonnegative().max(LIMITS.maxTokensPerRequest),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  /** Share of input tokens that is a repeated prefix (system prompt, shared context). */
  repeatedPrefixPercent: percent,
  /** Share of requests that can wait up to 24 hours. */
  batchEligiblePercent: percent,
  /** Absent means every field was entered by the user. */
  fieldOrigins: z.partialRecord(z.enum(ORIGIN_TRACKED_FIELDS), FieldOriginSchema).optional(),
});
export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const WorkloadSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(LIMITS.maxLines),
});
export type Workload = z.infer<typeof WorkloadSchema>;
