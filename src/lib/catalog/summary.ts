import type { SizeClass } from "@/lib/domain/catalog";

/**
 * The slice of the catalog the browser needs to render selectors.
 * Prices stay on the server; the client only gets names and ids.
 */
export interface CatalogSummary {
  providers: {
    id: string;
    name: string;
    models: { id: string; displayName: string; sizeClass: SizeClass }[];
  }[];
}

export function findModel(summary: CatalogSummary, providerId: string, modelId: string) {
  return summary.providers.find((p) => p.id === providerId)?.models.find((m) => m.id === modelId);
}
