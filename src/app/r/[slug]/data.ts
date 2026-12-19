import "server-only";
import { cache } from "react";
import { getPublicReport } from "@/server/reports/handle-reports";
import { getStores } from "@/server/store";

/** One lookup per request, shared by metadata, the page and the OG image. */
export const loadReport = cache((slug: string) => getPublicReport(getStores(), slug));
