import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { Container } from "@/components/container";
import { CopyLink } from "@/features/results/copy-link";
import { ResultsView } from "@/features/results/results-view";
import { formatUsd } from "@/lib/format";
import { env } from "@/server/env";
import { loadReport } from "./data";

export async function generateMetadata({ params }: PageProps<"/r/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const report = await loadReport(slug);
  if (!report) return { title: "Report not found", robots: { index: false } };
  const t = report.analysis.totals;
  const title =
    t.savingsMonthly > 0
      ? `${formatUsd(t.savingsAnnual)}/year less on LLM spend`
      : "This LLM stack is already cost-efficient";
  const description = `${formatUsd(t.currentMonthly)}/month today → ${formatUsd(t.optimizedMonthly)}/month optimised, across ${report.analysis.lines.length} workload${report.analysis.lines.length === 1 ? "" : "s"}. Prices from official provider pages.`;
  return {
    title,
    description,
    // Reports are shared by link, not listed in search engines.
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "article", url: `/r/${slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function ReportPage({ params }: PageProps<"/r/[slug]">) {
  return (
    <Container className="py-10 sm:py-14">
      <Suspense
        fallback={
          <div
            aria-busy="true"
            className="min-h-[150vh] animate-pulse rounded-2xl border border-line bg-surface"
          >
            <span className="sr-only">Loading report…</span>
          </div>
        }
      >
        <Report params={params} />
      </Suspense>
    </Container>
  );
}

async function Report({ params }: { params: PageProps<"/r/[slug]">["params"] }) {
  const { slug } = await params;
  const report = await loadReport(slug);
  if (!report) notFound();
  const created = new Date(report.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <p className="text-sm text-ink-muted">
          A read-only TokenWise report from {created}. Numbers are recalculated from published list
          prices; personal details are never shown.
        </p>
        <div className="flex shrink-0 gap-2">
          <CopyLink url={`${env.appBaseUrl}/r/${slug}`} />
          <ButtonLink href="/analyze">Run your own</ButtonLink>
        </div>
      </div>
      <ResultsView
        analysis={report.analysis}
        inputs={report.inputs}
        heading="LLM cost report"
        headingLevel={1}
      />
      <div className="rounded-2xl bg-ink p-6 text-white sm:p-8">
        <h2 className="text-xl font-semibold">What would your stack cost?</h2>
        <p className="mt-2 max-w-xl text-sm text-white/80">
          Describe your workloads in plain English or fill in a short form. Free, no login, about
          two minutes.
        </p>
        <a
          href="/analyze"
          className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-white px-5 text-sm font-semibold text-ink hover:bg-white/90"
        >
          Analyze my LLM spend
        </a>
      </div>
    </div>
  );
}
