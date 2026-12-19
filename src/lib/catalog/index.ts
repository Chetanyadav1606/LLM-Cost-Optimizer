import "server-only";
import { z } from "zod";
import anthropic from "../../../data/pricing/anthropic.json";
import deepseek from "../../../data/pricing/deepseek.json";
import google from "../../../data/pricing/google.json";
import groq from "../../../data/pricing/groq.json";
import mistral from "../../../data/pricing/mistral.json";
import openai from "../../../data/pricing/openai.json";
import {
  PricingRecordSchema,
  ProviderSchema,
  type PricingRecord,
  type Provider,
} from "../domain/catalog";
import type { CatalogSummary } from "./summary";

const ProviderFileSchema = z
  .object({ provider: ProviderSchema, models: z.array(PricingRecordSchema).min(1) })
  .superRefine((file, ctx) => {
    file.models.forEach((m, i) => {
      if (m.providerId !== file.provider.id) {
        ctx.addIssue({
          code: "custom",
          path: ["models", i, "providerId"],
          message: "provider mismatch",
        });
      }
    });
  });

export interface Catalog {
  providers: (Provider & { models: PricingRecord[] })[];
}

/**
 * Parsed once at module load. Invalid data throws, so a bad price file fails
 * the build/tests instead of silently producing wrong numbers.
 */
export function parseCatalog(files: unknown[]): Catalog {
  const providers = files.map((f) => {
    const parsed = ProviderFileSchema.parse(f);
    return { ...parsed.provider, models: parsed.models };
  });
  const ids = new Set<string>();
  for (const p of providers) {
    for (const m of p.models) {
      const key = `${p.id}/${m.modelId}`;
      if (ids.has(key)) throw new Error(`Duplicate model in catalog: ${key}`);
      ids.add(key);
    }
  }
  return { providers };
}

export const catalog: Catalog = parseCatalog([openai, anthropic, google, mistral, deepseek, groq]);

const SIZE_ORDER = { flagship: 0, mid: 1, small: 2 } as const;

export function toCatalogSummary(c: Catalog): CatalogSummary {
  return {
    providers: c.providers.map((p) => ({
      id: p.id,
      name: p.name,
      models: [...p.models]
        .sort((a, b) => SIZE_ORDER[a.sizeClass] - SIZE_ORDER[b.sizeClass])
        .map((m) => ({ id: m.modelId, displayName: m.displayName, sizeClass: m.sizeClass })),
    })),
  };
}
