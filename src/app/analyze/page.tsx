import type { Metadata } from "next";
import { ButtonLink } from "@/components/button-link";
import { Container } from "@/components/container";

export const metadata: Metadata = { title: "Analyze your LLM spend" };

/** Placeholder until the workload builder lands (Phase 2). Says so honestly. */
export default function AnalyzePage() {
  return (
    <Container className="py-20">
      <h1 className="text-3xl font-semibold tracking-tight">Analyze your LLM spend</h1>
      <p className="mt-4 max-w-xl text-ink-muted">
        The workload builder is under construction and isn&apos;t available yet.
      </p>
      <ButtonLink href="/" variant="secondary" className="mt-8">
        Back to home
      </ButtonLink>
    </Container>
  );
}
