/** Minimal provider-neutral interface so the intake handler can be tested without network. */
export interface LlmRequest {
  system: string;
  user: string;
  jsonSchema: Record<string, unknown>;
  schemaName: string;
  maxCompletionTokens: number;
  signal: AbortSignal;
}
export interface LlmResult {
  text: string;
  finishReason: string | null;
  usage: { inputTokens: number; outputTokens: number } | null;
}
export class LlmProviderError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
    this.name = "LlmProviderError";
  }
}
export interface LlmClient {
  complete(req: LlmRequest): Promise<LlmResult>;
}

/** Groq's OpenAI-compatible chat completions endpoint, strict structured outputs. */
export function createGroqClient(apiKey: string, model: string): LlmClient {
  return {
    async complete(req) {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        signal: req.signal,
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: req.system },
            { role: "user", content: req.user },
          ],
          response_format: {
            type: "json_schema",
            json_schema: { name: req.schemaName, strict: true, schema: req.jsonSchema },
          },
          max_completion_tokens: req.maxCompletionTokens,
          reasoning_effort: "low",
          include_reasoning: false,
          stream: false,
        }),
      });
      if (!res.ok) {
        // Never surface the provider's raw error body to users; it can echo input.
        throw new LlmProviderError(`Provider returned HTTP ${res.status}`, res.status);
      }
      const data = (await res.json()) as {
        choices?: { message?: { content?: string | null }; finish_reason?: string | null }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const choice = data.choices?.[0];
      const u = data.usage;
      return {
        text: choice?.message?.content ?? "",
        finishReason: choice?.finish_reason ?? null,
        usage:
          u && typeof u.prompt_tokens === "number" && typeof u.completion_tokens === "number"
            ? { inputTokens: u.prompt_tokens, outputTokens: u.completion_tokens }
            : null,
      };
    },
  };
}
