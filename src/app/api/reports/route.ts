import { reportDeps } from "@/server/deps";
import { readBodyCapped } from "@/server/request-meta";
import { handleCreateReport, MAX_REPORT_BODY_BYTES } from "@/server/reports/handle-reports";

export async function POST(request: Request) {
  const raw = await readBodyCapped(request, MAX_REPORT_BODY_BYTES);
  if (raw === null) {
    return Response.json(
      { ok: false, error: "body_too_large", message: "Request body is too large." },
      { status: 413 },
    );
  }
  const result = await handleCreateReport(raw, reportDeps(request));
  return Response.json(result.body, { status: result.status });
}
