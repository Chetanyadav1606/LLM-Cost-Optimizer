import "server-only";
import { env } from "../env";
import { createMemoryStores } from "./memory";
import { createPostgresStores } from "./postgres";
import type { Stores } from "./types";

export type * from "./types";

let stores: Stores | undefined;

/** Postgres when DATABASE_URL is set; otherwise an in-process fallback. */
export function getStores(): Stores {
  stores ??= env.databaseUrl ? createPostgresStores(env.databaseUrl) : createMemoryStores();
  return stores;
}
