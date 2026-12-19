import { getPublicReport } from "@/server/reports/handle-reports";
import { getStores } from "@/server/store";

/** Privacy-safe public report (same data as the /r/[slug] page). */
export async function GET(_request: Request, ctx: RouteContext<"/api/reports/[slug]">) {
  const { slug } = await ctx.params;
  const report = await getPublicReport(getStores(), slug);
  if (!report) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  return Response.json({ ok: true, report });
}
