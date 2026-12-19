import { z } from "zod";
import type { CatalogSummary } from "@/lib/catalog/summary";
import { INTAKE_JSON_SCHEMA, INTAKE_LIMITS, INTAKE_PROMPT_VERSION } from "@/lib/ai/intake-schema";
import { buildIntakeSystemPrompt, buildIntakeUserMessage } from "@/lib/ai/intake-prompt";
import { normalizeIntake, type ProposedLine } from "@/lib/ai/normalize-intake";
import { checkRateLimits, RATE_RULES } from "../rate-limit";
import type { BudgetStore, RateLimitStore } from "../store/types";
import { LlmProviderError, type LlmClient } from "./llm-client";

export type IntakeErrorCode =
  | "invalid_input"
  | "too_long"
  | "rate_limited"
  | "disabled"
  | "budget_exhausted"
  | "timeout"
  | "invalid_output"
  | "no_workloads"
  | "provider_error";

export type IntakeResponse =
  | {
      status: 200;
      body: { ok: true; lines: ProposedLine[]; unmatched: string; promptVersion: string };
    }
  | {
      status: number;
      body: { ok: false; error: IntakeErrorCode; message: string; retryAfterSeconds?: number };
      headers?: Record<string, string>;
    };

export interface IntakeDeps {
  enabled: boolean;
  /** USD per 1M tokens for the configured model; null means unpriced, so AI stays off. */
  pricing: { inputPerMTok: number; outputPerMTok: number } | null;
  dailyBudgetUsd: number;
  llm: LlmClient | null;
  budget: BudgetStore;
  rateLimits: RateLimitStore;
  catalog: CatalogSummary;
  subject: string;
  now: () => number;
  newId: () => string;
}

const BodySchema = z.object({ description: z.string() });

const MESSAGES: Record<IntakeErrorCode, string> = {
  invalid_input: "Please describe your LLM usage in a sentence or two.",
  too_long: `Please keep the description under ${INTAKE_LIMITS.maxDescriptionChars.toLocaleString("en-US")} characters.`,
  rate_limited:
    "You've used the AI reader a lot in a short time. Try again shortly, or fill in the form below.",
  disabled: "The AI reader is turned off right now. You can still fill in the form below.",
  budget_exhausted:
    "The AI reader has reached today's free usage limit. It resets at midnight UTC; the form below works as normal.",
  timeout: "The AI reader took too long to answer. Please fill in the form below, or try again.",
  invalid_output:
    "The AI reader's answer didn't make sense, so we discarded it. Please fill in the form below.",
  provider_error: "The AI reader is unavailable right now. Please fill in the form below.",
  no_workloads:
    "We couldn't find an LLM workload in that description. Try naming the model, what it does and roughly how many requests, or fill in the form below.",
};

function fail(code: IntakeErrorCode, status: number, retryAfterSeconds?: number): IntakeResponse {
  return {
    status,
    body: {
      ok: false,
      error: code,
      message: MESSAGES[code],
      ...(retryAfterSeconds ? { retryAfterSeconds } : {}),
    },
    ...(retryAfterSeconds ? { headers: { "retry-after": String(retryAfterSeconds) } } : {}),
  };
}

const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const bytes = (s: string) => new TextEncoder().encode(s).length;

/**
 * Order matters: cheap checks first, then the kill switch, then the atomic
 * budget reservation for the worst case, and only then the model call.
 */
export async function handleIntake(rawBody: string, deps: IntakeDeps): Promise<IntakeResponse> {
  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(JSON.parse(rawBody));
  } catch {
    return fail("invalid_input", 400);
  }
  const description = body.description.trim();
  if (description.length < 10) return fail("invalid_input", 422);
  if (description.length > INTAKE_LIMITS.maxDescriptionChars) return fail("too_long", 413);

  const wait = await checkRateLimits(
    deps.rateLimits,
    deps.subject,
    [RATE_RULES.intakeMinute, RATE_RULES.intakeDay],
    deps.now(),
  );
  if (wait !== null) return fail("rate_limited", 429, wait);

  if (!deps.enabled || !deps.llm || !deps.pricing) return fail("disabled", 503);

  const system = buildIntakeSystemPrompt(deps.catalog);
  const user = buildIntakeUserMessage(description);
  // Upper bound: a token is never smaller than one UTF-8 byte, plus a margin for message framing.
  const worstInputTokens = bytes(system) + bytes(user) + 200;
  const costOf = (inTok: number, outTok: number) =>
    (inTok * deps.pricing!.inputPerMTok + outTok * deps.pricing!.outputPerMTok) / 1_000_000;
  const reserved = costOf(worstInputTokens, INTAKE_LIMITS.maxCompletionTokens);
  const day = utcDay(deps.now());

  if (!(await deps.budget.reserve(day, reserved, deps.dailyBudgetUsd))) {
    return fail("budget_exhausted", 503);
  }

  let actual = reserved;
  try {
    const result = await deps.llm.complete({
      system,
      user,
      jsonSchema: INTAKE_JSON_SCHEMA as unknown as Record<string, unknown>,
      schemaName: "workload_lines",
      maxCompletionTokens: INTAKE_LIMITS.maxCompletionTokens,
      signal: AbortSignal.timeout(INTAKE_LIMITS.timeoutMs),
    });
    if (result.usage) actual = costOf(result.usage.inputTokens, result.usage.outputTokens);

    const normalized = normalizeIntake(result.text, deps.catalog, deps.newId);
    if (!normalized.ok) {
      return normalized.reason === "no_lines"
        ? fail("no_workloads", 422)
        : fail("invalid_output", 502);
    }
    return {
      status: 200,
      body: {
        ok: true,
        lines: normalized.lines,
        unmatched: normalized.unmatched,
        promptVersion: INTAKE_PROMPT_VERSION,
      },
    };
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      return fail("timeout", 504);
    }
    if (error instanceof LlmProviderError) {
      // Providers don't bill failed 5xx/429 requests.
      if (error.status !== null && (error.status >= 500 || error.status === 429)) actual = 0;
      return fail("provider_error", 502);
    }
    return fail("provider_error", 502);
  } finally {
    await deps.budget.settle(day, reserved, actual);
  }
}
