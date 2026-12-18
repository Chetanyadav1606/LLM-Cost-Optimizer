import { ButtonLink } from "@/components/button-link";
import { Container } from "@/components/container";

const steps = [
  {
    title: "Describe your workload",
    body: "Type it in plain English, or fill in each workload: model, monthly requests and rough prompt and response sizes. Several workloads are fine.",
  },
  {
    title: "Review what we understood",
    body: "If AI read your description, every inferred value is marked so you can check and edit it before any number is calculated.",
  },
  {
    title: "Get a sourced breakdown",
    body: "See today's spend, cheaper models that meet your quality bar for that task, the pricing levers you're missing, and the trade-offs.",
  },
];

const levers = [
  {
    name: "Right-size the model",
    body: "The cheapest model whose quality tier for your task type meets your requirement, with the benchmark behind each tier.",
  },
  {
    name: "Route easy requests",
    body: "When you must stay on a frontier model, send a stated share of simple requests to a small model.",
  },
  {
    name: "Prompt caching",
    body: "Your repeated system prompt and shared context, priced with each provider's real cache read and write rates.",
  },
  {
    name: "Batch pricing",
    body: "Traffic that can wait up to 24 hours, at the provider's published batch discount.",
  },
];

const faqs = [
  {
    q: "Is my data stored?",
    a: "Not unless you choose to save a report. Your draft lives in your browser. A saved report stores workload numbers and results; your email is kept private and never appears on the public share page.",
  },
  {
    q: "How accurate is this?",
    a: "The maths is exact for the inputs you give it, using each provider's published list prices (each with its source and the date we checked it). Your real bill depends on how accurate your token estimates are. Cheaper models are matched by quality tier, not guaranteed to give identical output.",
  },
  {
    q: "Do you use AI to calculate my savings?",
    a: "No. AI is only used to turn a plain-English description into form fields, which you review. All costs and recommendations come from deterministic code you can audit.",
  },
];

export default function Home() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <Container className="py-16 sm:py-24">
          <p className="mb-4 text-sm font-semibold tracking-wide text-accent uppercase">
            Free LLM cost check · no login
          </p>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            Find out what your LLM bill should cost.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-pretty text-ink-muted">
            Describe your workload in plain English or numbers. Get a sourced, model-by-model
            savings breakdown in under a minute.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/analyze">Analyze my LLM spend</ButtonLink>
            <ButtonLink href="#how-it-works" variant="secondary">
              How it works
            </ButtonLink>
          </div>
        </Container>
      </section>

      <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20">
        <Container className="py-16 sm:py-20">
          <h2 id="how-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} className="rounded-xl border border-line bg-surface p-6">
                <span className="font-mono text-sm text-ink-subtle">0{i + 1}</span>
                <h3 className="mt-3 font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section
        id="levers"
        aria-labelledby="levers-heading"
        className="scroll-mt-20 border-y border-line bg-surface"
      >
        <Container className="py-16 sm:py-20">
          <h2 id="levers-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            What we check, in this order
          </h2>
          <p className="mt-3 max-w-2xl text-ink-muted">
            Levers interact, so we apply them one after another and never count the same dollar
            twice. Meterline&apos;s committed-capacity discount is shown separately, never mixed
            into the savings.
          </p>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2">
            {levers.map((lever, i) => (
              <li key={lever.name} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft font-mono text-sm text-accent-strong"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{lever.name}</h3>
                  <p className="mt-1 text-sm leading-6 text-ink-muted">{lever.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20">
        <Container className="py-16 sm:py-20">
          <h2 id="faq-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            FAQ
          </h2>
          <div className="mt-8 divide-y divide-line rounded-xl border border-line bg-surface">
            {faqs.map((item) => (
              <details key={item.q} className="group p-5">
                <summary className="cursor-pointer list-none font-medium marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {item.q}
                    <span aria-hidden="true" className="text-ink-subtle group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-ink-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
