import { env } from "@/server/env";

/** Liveness plus which optional features are on. Never reveals values or secrets. */
export function GET() {
  return Response.json({
    ok: true,
    features: {
      aiIntake: env.llm.enabled && !!env.llm.apiKey,
      database: !!env.databaseUrl,
      email: !!env.email.resendApiKey && !!env.email.from,
    },
  });
}
