import "server-only";
import { nanoid } from "nanoid";
import { catalog } from "@/lib/catalog";
import { tierLookup } from "@/lib/catalog/tiers";
import { createResendSender } from "./email";
import { env } from "./env";
import type { LeadDeps } from "./leads/handle-lead";
import { clientIp, hashIp } from "./request-meta";
import type { ReportDeps } from "./reports/handle-reports";
import { getStores } from "./store";

/** Reports and leads need a shared database in production; memory is fine locally. */
export const persistenceAvailable = () => !!env.databaseUrl || !env.isProduction;

export function reportDeps(request: Request): ReportDeps {
  return {
    stores: getStores(),
    persistent: persistenceAvailable(),
    catalog,
    tiers: tierLookup,
    subject: hashIp(clientIp(request.headers), env.ipHashSalt),
    now: Date.now,
    newSlug: () => nanoid(16),
    baseUrl: env.appBaseUrl,
  };
}

export function leadDeps(request: Request): LeadDeps {
  return {
    stores: getStores(),
    persistent: persistenceAvailable(),
    email: createResendSender(env.email.resendApiKey, env.email.from),
    subject: hashIp(clientIp(request.headers), env.ipHashSalt),
    now: Date.now,
    newId: () => crypto.randomUUID(),
    baseUrl: env.appBaseUrl,
  };
}
