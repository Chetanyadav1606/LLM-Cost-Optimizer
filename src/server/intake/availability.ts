import "server-only";
import { env } from "../env";

/**
 * AI intake runs only when switched on and keyed. In production it also needs
 * the shared database, because the $5/day cap must hold across all server
 * instances; without it the tool runs in manual-only mode.
 */
export function isIntakeAvailable(): boolean {
  return env.llm.enabled && !!env.llm.apiKey && (!!env.databaseUrl || !env.isProduction);
}
