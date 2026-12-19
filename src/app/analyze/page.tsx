import type { Metadata } from "next";
import { Container } from "@/components/container";
import { WorkloadBuilder } from "@/features/workloads/workload-builder";
import { catalog, toCatalogSummary } from "@/lib/catalog";
import { isIntakeAvailable } from "@/server/intake/availability";

export const metadata: Metadata = {
  title: "Analyze your LLM spend",
  description: "Describe each LLM workload you run and see what it should cost.",
};

export default function AnalyzePage() {
  const summary = toCatalogSummary(catalog);
  const modelCount = summary.providers.reduce((n, p) => n + p.models.length, 0);

  return (
    <Container className="py-10 sm:py-14">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Describe your LLM workloads
        </h1>
        <p className="mt-3 text-ink-muted">
          Add one entry per job you run, such as a support chatbot or a nightly tagging run. Rough
          numbers are fine: you&apos;ll see which inputs matter most in the results.
        </p>
        <p className="mt-2 text-sm text-ink-subtle">
          {modelCount} models from {summary.providers.length} providers, priced from official
          pricing pages.
        </p>
      </div>
      <div className="mt-8 max-w-4xl">
        <WorkloadBuilder catalog={summary} intakeEnabled={isIntakeAvailable()} />
      </div>
    </Container>
  );
}
