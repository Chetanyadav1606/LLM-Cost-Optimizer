import "server-only";

/**
 * Server configuration, read once from environment variables. Nothing here is
 * ever sent to the browser. Missing optional services degrade features
 * (AI intake, saving, email) instead of crashing the app.
 */
export interface ServerEnv {
  appBaseUrl: string;
  ipHashSalt: string;
  databaseUrl: string | null;
  llm: {
    enabled: boolean;
    provider: "groq";
    apiKey: string | null;
    model: string;
    dailyBudgetUsd: number;
  };
  email: { resendApiKey: string | null; from: string | null };
  isProduction: boolean;
}

function readNumber(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function readEnv(source: Record<string, string | undefined> = process.env): ServerEnv {
  const empty = (v: string | undefined) => (v && v.trim() !== "" ? v.trim() : null);
  return {
    appBaseUrl: (
      empty(source.APP_BASE_URL) ??
      // Set automatically on Vercel, e.g. "tokenwise.vercel.app".
      (empty(source.VERCEL_PROJECT_PRODUCTION_URL)
        ? `https://${source.VERCEL_PROJECT_PRODUCTION_URL}`
        : "http://localhost:3000")
    ).replace(/\/$/, ""),
    ipHashSalt: empty(source.IP_HASH_SALT) ?? "tokenwise-dev-salt",
    databaseUrl: empty(source.DATABASE_URL),
    llm: {
      enabled: source.LLM_ENABLED === "true",
      provider: "groq",
      apiKey: empty(source.GROQ_API_KEY),
      model: empty(source.LLM_MODEL) ?? "openai/gpt-oss-120b",
      // The hard cap can be lowered by config but never raised above $5.
      dailyBudgetUsd: Math.min(readNumber(source.LLM_DAILY_BUDGET_USD, 5), 5),
    },
    email: { resendApiKey: empty(source.RESEND_API_KEY), from: empty(source.EMAIL_FROM) },
    isProduction: source.NODE_ENV === "production",
  };
}

export const env = readEnv();
