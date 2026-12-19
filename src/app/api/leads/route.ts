import { leadDeps } from "@/server/deps";
import { handleLead, MAX_LEAD_BODY_BYTES } from "@/server/leads/handle-lead";
import { readBodyCapped } from "@/server/request-meta";

export async function POST(request: Request) {
  const raw = await readBodyCapped(request, MAX_LEAD_BODY_BYTES);
  if (raw === null) {
    return Response.json(
      { ok: false, error: "body_too_large", message: "Request body is too large." },
      { status: 413 },
    );
  }
  const result = await handleLead(raw, leadDeps(request));
  return Response.json(result.body, { status: result.status });
}
