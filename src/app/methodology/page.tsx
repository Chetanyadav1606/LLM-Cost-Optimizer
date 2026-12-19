import type { Metadata } from "next";
import { Container } from "@/components/container";
import { ButtonLink } from "@/components/button-link";
import { REPO_URL } from "@/features/results/labels";
import {
  BATCH_RATIONALE,
  CACHING_RATIONALE,
  COMMITTED_RATIONALE,
  LEVER_ORDER_RATIONALE,
  MODEL_CHOICE_RATIONALE,
  ROUTING_RATIONALE,
} from "@/lib/cost-engine";

export const metadata: Metadata = {
  title: "How TokenWise calculates savings",
  description:
    "The four levers, the order they are applied in, every assumption, and where the prices and quality tiers come from.",
};

const STEPS = [
  { title: "Model choice", body: MODEL_CHOICE_RATIONALE },
  { title: "Routing", body: ROUTING_RATIONALE },
  { title: "Prompt caching", body: CACHING_RATIONALE },
  { title: "Batch", body: BATCH_RATIONALE },
];

export default function MethodologyPage() {
  return (
    <Container className="py-10 sm:py-14">
      <article className="max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          How TokenWise calculates savings
        </h1>
        <p className="mt-4 text-lg text-ink-muted">
          Every number comes from fixed rules and published list prices. No AI is involved in the
          maths; the optional AI reader only fills in the form for you to check.
        </p>

        <h2 className="mt-10 text-xl font-semibold">Your current cost</h2>
        <p className="mt-2 text-ink-muted">
          Requests per month × (input tokens × input price + output tokens × output price), using
          the model&apos;s standard per-million-token price from the provider&apos;s pricing page.
        </p>

        <h2 className="mt-10 text-xl font-semibold">Four levers, always in this order</h2>
        <p className="mt-2 text-ink-muted">{LEVER_ORDER_RATIONALE}</p>
        <ol className="mt-6 flex flex-col gap-5">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-line bg-surface p-5">
              <h3 className="font-semibold">
                <span className="mr-2 text-accent-strong tabular-nums">{i + 1}.</span>
                {s.title}
              </h3>
              <p className="mt-2 text-sm text-ink-muted">{s.body}</p>
            </li>
          ))}
        </ol>

        <h2 className="mt-10 text-xl font-semibold">Meterline committed capacity</h2>
        <p className="mt-2 text-ink-muted">{COMMITTED_RATIONALE}</p>

        <h2 className="mt-10 text-xl font-semibold">Where the data comes from</h2>
        <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-ink-muted">
          <li>
            Prices: each provider&apos;s official pricing page, with the URL and the date we checked
            it, in{" "}
            <a className="underline" href={`${REPO_URL}/blob/main/PRICING_SOURCES.md`}>
              PRICING_SOURCES.md
            </a>
            . If a provider doesn&apos;t publish a price (for example a cached-input price), we
            treat that discount as unavailable rather than guess.
          </li>
          <li>
            Quality tiers: fixed thresholds on public benchmarks and leaderboards, per task type, in{" "}
            <a className="underline" href={`${REPO_URL}/blob/main/MODEL_TIERS.md`}>
              MODEL_TIERS.md
            </a>
            . A model with no qualifying evidence is never recommended.
          </li>
        </ul>

        <h2 className="mt-10 text-xl font-semibold">What this is not</h2>
        <p className="mt-2 text-ink-muted">
          An estimate, not a quote or a guarantee. Two models in the same tier can still behave
          differently on your prompts, so test a recommended switch on real traffic before moving.
          Volume discounts, free tiers and taxes are not included.
        </p>

        <div className="mt-10">
          <ButtonLink href="/analyze">Analyze my LLM spend</ButtonLink>
        </div>
      </article>
    </Container>
  );
}
