import { z } from "zod";
import { ORIGIN_TRACKED_FIELDS, QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/domain/workload";

/** Version of the prompt + schema pair. Bump when either changes (see PROMPTS.md). */
export const INTAKE_PROMPT_VERSION = "intake-v1";

/** Hard limits on what we send to and accept from the model. */
export const INTAKE_LIMITS = {
  maxDescriptionChars: 2_000,
  maxBodyBytes: 8 * 1024,
  maxCompletionTokens: 3_000,
  timeoutMs: 20_000,
  maxLines: 20,
} as const;

/**
 * What the model must return. Every field is required and nullable so the
 * schema works in strict structured-output mode; null means "not stated and
 * not reasonably inferable". Ranges are checked later in code, not trusted.
 */
export const IntakeLineSchema = z.object({
  label: z.string(),
  providerId: z.string().nullable(),
  modelId: z.string().nullable(),
  requestsPerMonth: z.number().nullable(),
  inputTokensPerRequest: z.number().nullable(),
  outputTokensPerRequest: z.number().nullable(),
  taskType: z.enum(TASK_TYPES).nullable(),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS).nullable(),
  repeatedPrefixPercent: z.number().nullable(),
  batchEligiblePercent: z.number().nullable(),
  inferredFields: z.array(z.enum(ORIGIN_TRACKED_FIELDS)),
  notes: z.string(),
});
export const IntakeOutputSchema = z.object({
  lines: z.array(IntakeLineSchema),
  unmatched: z.string(),
});
export type IntakeOutput = z.infer<typeof IntakeOutputSchema>;

const nullable = (type: string, extra: Record<string, unknown> = {}) => ({
  type: [type, "null"],
  ...extra,
});

/** Hand-written JSON Schema for the provider's strict mode (all required, no extra keys). */
export const INTAKE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["lines", "unmatched"],
  properties: {
    lines: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "label",
          "providerId",
          "modelId",
          "requestsPerMonth",
          "inputTokensPerRequest",
          "outputTokensPerRequest",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixPercent",
          "batchEligiblePercent",
          "inferredFields",
          "notes",
        ],
        properties: {
          label: { type: "string", description: "Short name for the workload, max 80 chars" },
          providerId: nullable("string", { description: "Provider id from the catalog list" }),
          modelId: nullable("string", { description: "Model id from the catalog list" }),
          requestsPerMonth: nullable("integer"),
          inputTokensPerRequest: nullable("integer"),
          outputTokensPerRequest: nullable("integer"),
          taskType: { type: ["string", "null"], enum: [...TASK_TYPES, null] },
          qualityRequirement: { type: ["string", "null"], enum: [...QUALITY_REQUIREMENTS, null] },
          repeatedPrefixPercent: nullable("number", { description: "0-100" }),
          batchEligiblePercent: nullable("number", { description: "0-100" }),
          inferredFields: {
            type: "array",
            items: { type: "string", enum: [...ORIGIN_TRACKED_FIELDS] },
            description: "Fields you estimated rather than read from the description",
          },
          notes: { type: "string", description: "One short sentence on what you assumed" },
        },
      },
    },
    unmatched: {
      type: "string",
      description: "Anything in the description you could not map to a workload, or empty",
    },
  },
} as const;
