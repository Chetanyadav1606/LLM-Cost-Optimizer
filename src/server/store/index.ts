import "server-only";
import { env } from "../env";
import { createMemoryStores } from "./memory";
import { createPostgresStores } from "./postgres";
import type { Stores } from "./types";

export type * from "./types";

// Kept on globalThis because Next bundles route handlers and pages separately;
// a module-level variable would give each bundle its own in-memory store.
const holder = globalThis as typeof globalThis & { __tokenwiseStores?: Stores };

/** Postgres when DATABASE_URL is set; otherwise an in-process fallback. */
export function getStores(): Stores {
  holder.__tokenwiseStores ??= env.databaseUrl
    ? createPostgresStores(env.databaseUrl)
    : createMemoryStores();
  return holder.__tokenwiseStores;
}
