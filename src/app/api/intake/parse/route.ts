import { catalog, toCatalogSummary } from "@/lib/catalog";
import { INTAKE_LIMITS } from "@/lib/ai/intake-schema";
import { env } from "@/server/env";
import { isIntakeAvailable } from "@/server/intake/availability";
import { handleIntake } from "@/server/intake/handle-intake";
import { createGroqClient } from "@/server/intake/llm-client";
import { clientIp, hashIp, readBodyCapped } from "@/server/request-meta";
import { getStores } from "@/server/store";

const summary = toCatalogSummary(catalog);

/** Plain-English intake. The only route that calls an LLM. */
export async function POST(request: Request) {
  const raw = await readBodyCapped(request, INTAKE_LIMITS.maxBodyBytes);
  if (raw === null) {
    return Response.json(
      { ok: false, error: "too_long", message: "That description is too long." },
      { status: 413 },
    );
  }
  const stores = getStores();
  const priced = catalog.providers
    .find((p) => p.id === env.llm.provider)
    ?.models.find((m) => m.modelId === env.llm.model);

  const result = await handleIntake(raw, {
    enabled: isIntakeAvailable(),
    pricing: priced
      ? {
          inputPerMTok: Number(priced.inputUsdPerMTok),
          outputPerMTok: Number(priced.outputUsdPerMTok),
        }
      : null,
    dailyBudgetUsd: env.llm.dailyBudgetUsd,
    llm: env.llm.apiKey ? createGroqClient(env.llm.apiKey, env.llm.model) : null,
    budget: stores.budget,
    rateLimits: stores.rateLimits,
    catalog: summary,
    subject: hashIp(clientIp(request.headers), env.ipHashSalt),
    now: Date.now,
    newId: () => crypto.randomUUID(),
  });
  return Response.json(result.body, {
    status: result.status,
    headers: "headers" in result ? result.headers : undefined,
  });
}
