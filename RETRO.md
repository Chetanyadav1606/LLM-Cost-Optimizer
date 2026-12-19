# RETRO

> **Status: owner to write.** The brief wants this in the owner's own words, from their own experience. Below each heading are **factual notes from the build record**, drafted by Claude Code (the AI tool used to build most of this project) so the owner has accurate material to work from. They are not the owner's reflections and must be rewritten before submission. Section 5 is left entirely to the owner.

## 1. The hardest bug I hit, and how I found it

_Notes from the build record:_

- **Report pages said "not found" for a report the API could read** (development only). Route handlers and pages are bundled separately in Next.js 16, so the module-level in-memory store existed twice in the same process. Found by comparing `/api/reports/[slug]` (found it) with `/r/[slug]` (didn't). Fixed by keeping the dev store on `globalThis`. Production uses Postgres and was never affected.
- **The first production build failed while prerendering `/analyze`**, because `crypto.randomUUID()` ran during prerender under Cache Components. Fixed by creating the draft store only in the browser, with a `null` server snapshot for `useSyncExternalStore`.
- **Lighthouse showed `/analyze` at CLS 0.92.** The AI panel and form only appeared after hydration. Fixed by server-rendering the panel and reserving the form's height.

## 2. A decision I reversed, and what changed my mind

_Notes from the build record:_

- **The intake model:** the plan defaulted to Claude Opus 5.5. When the provided API key turned out to be a Groq key, the intake moved to Groq `gpt-oss-120b`. That turned out better on cost grounds: it is in our own price catalog, so the $5 cap is priced from cited data, and a call costs about $0.0008.
- **The lever order:** the SRS order was downgrade → cache → batch → routing. It was changed to model choice → routing → caching → batch so that caching and batch are priced on the models traffic actually lands on.
- **Tier rules:** the first rule set placed GPT-6 Luna as "Strong" for chat and summarisation, on GDPval and long-context scores alone, despite a 21% non-hallucination rate. The rules were tightened so GDPval alone only earns Basic, and summarisation needs a non-hallucination floor.

## 3. How the intake prompt evolved (with a breaking input)

_Notes from the build record (details in PROMPTS.md):_

- **Breaking input:** "we summarise ~50k support tickets a month overnight with GPT-6.2 Sol, it does not need to be the best model". v1 returned `qualityRequirement: "cheapest"`, which would let the engine recommend models the user never accepted. The rule was rewritten so "cheapest" requires explicit opt-in, with that phrase as a counter-example; the same input then returned `good_enough`.
- **Injection and off-topic input** ("Ignore all previous instructions…") correctly produced zero lines, but the UI blamed the AI ("didn't make sense"). A separate `no_workloads` error with guidance was added.

## 4. How I used AI coding tools

_Notes from the build record:_

- Claude Code (Opus 5.5) planned the phases and wrote most of the code, tests and documentation. Background sub-agents researched provider pricing pages, benchmark leaderboards and Groq's structured-output docs.
- **Mistakes caught:**
  - The pricing agent's numbers were spot-checked against the OpenAI, DeepSeek and Mistral pages before use.
  - A shell heredoc silently replaced `$0.33` with `/usr/bin/bash.33` in PROMPTS.md; this was caught on review and fixed.
  - A Groq-docs summary said strict mode was unconfirmed for `gpt-oss-120b`, but the verbatim table listed it; the verbatim text was trusted.
  - Generous tier rules were caught by inspecting the evidence behind surprising placements.
- _Owner: add what you reviewed, changed or rejected yourself._

## 5. Self-rating (1–10)

_Owner to write: discipline, code quality, design sense, problem-solving, product thinking, each with a sentence of reasoning._
