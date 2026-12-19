# Simulated interview examples (practice material)

> **⚠ SIMULATED EXAMPLES — NOT CUSTOMER INTERVIEWS.**
> Every participant, quote, dollar figure and reaction on this page is **invented for illustration**. None of it is evidence, none of it informed the product, and none of it may be cited in GTM.md, UNIT_ECONOMICS.md, METRICS.md or anywhere else. The real conversations go in [CUSTOMER_CONVERSATIONS.md](../../CUSTOMER_CONVERSATIONS.md).
>
> **What this page is for:** rehearsing the interview guide before the real calls — showing what a useful answer sounds like, where to probe, and which of our assumptions an interview could break. The "product improvement" in each example is a **hypothesis to test**, not a change that was made.

The three profiles were chosen to disagree with each other on purpose: one cares most about output quality, one about unpredictable spend, one about latency and engineering effort. Real interviews will be messier than this.

---

## Example A — AI/ML developer (SIMULATED)

|                        |                                                                                                                                              |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Participant**        | "A.", fictional ML engineer                                                                                                                  |
| **Role / stage**       | ML engineer at a fictional 40-person B2B analytics company (Series A)                                                                        |
| **Monthly LLM spend**  | _Illustrative:_ ~$2,500/month                                                                                                                |
| **Models / providers** | A frontier Anthropic model for report generation, an OpenAI mini-tier model for classification, an open-weight model on Groq for experiments |

**Q: How did you choose the model you use for report generation?**
"Honestly? We ran maybe forty internal examples through three models and picked the one the PM liked best. It wasn't scientific. And we never went back once it worked."

**Q: Have you tried moving any of it to cheaper models?**
"Classification, yes — that was easy, it's a label, you can measure it. Reports, no. When a report is subtly wrong a customer screenshots it to their boss. A $2,000 bill is cheaper than that conversation."

**Q: TokenWise suggests a cheaper model for one of your workloads. Reaction?**
"Benchmarks don't tell me anything about _my_ prompts. I'd want to paste in ten of my real inputs and see both outputs side by side. If I can't do that, the recommendation is a guess with a nice chart."

**Illustrative quotes**

> "It wasn't scientific. And we never went back once it worked."
> "A $2,000 bill is cheaper than that conversation."
> "The recommendation is a guess with a nice chart."

- **Problems:** no eval set for generative tasks, so model changes feel risky; nobody owns revisiting old choices.
- **Existing practice:** cheap model for classification; prompt trimming; no caching yet ("didn't know our prefix was long enough to matter").
- **Trust in estimates:** low for quality claims, high for arithmetic. Trusts the maths, not the tiering.
- **Most surprising (illustrative):** the cost of a wrong output is visible to the business, but the cost of a bloated bill isn't.
- **Hypothesis to test:** add a "test with your own examples" step, or at least a downloadable side-by-side eval template, next to every model-switch recommendation.

---

## Example B — Startup founder / CTO (SIMULATED)

|                        |                                                                      |
| ---------------------- | -------------------------------------------------------------------- |
| **Participant**        | "B.", fictional technical co-founder                                 |
| **Role / stage**       | CTO of a fictional 6-person pre-seed SaaS (customer-support copilot) |
| **Monthly LLM spend**  | _Illustrative:_ ~$600/month, was ~$150 three months ago              |
| **Models / providers** | One OpenAI flagship model for everything                             |

**Q: Tell me about the last time the bill surprised you.**
"A customer onboarded and imported two years of tickets. Our summarizer ran on all of it. The invoice came in at four times normal and I found out from my co-founder, who handles the card."

**Q: What did you do?**
"Added a hard cap in the dashboard and a Slack alert. Didn't change models — I don't have time to re-test prompts. I just wanted to stop being surprised."

**Q: What do you think of TokenWise's savings number?**
"The annual number is nice for a pitch deck, I guess. What I actually want is: what happens to my bill when I have ten customers instead of three? Savings are secondary to predictability right now."

**Q: Would you take a call about committed capacity?**
"Not at $600. Maybe never — I'm not committing to a year with anyone when I don't know what my product is in six months."

**Illustrative quotes**

> "I found out from my co-founder, who handles the card."
> "I just wanted to stop being surprised."
> "Savings are secondary to predictability right now."

- **Problems:** spend scales with a few large customers, not with user count; no per-customer cost attribution.
- **Existing practice:** provider spend cap, alerting; no batching even though the backfill was not time-sensitive.
- **Trust in estimates:** moderate — trusts it if the assumptions are visible, but the number doesn't drive a decision at this size.
- **Most surprising (illustrative):** the pain is variance, not the average. The backfill job was a perfect batch candidate and they never considered it.
- **Hypothesis to test:** a "what if traffic grows N×" slider on the results page, and calling out one-off backfills explicitly as batch candidates.

---

## Example C — Backend engineer (SIMULATED)

|                        |                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| **Participant**        | "C.", fictional senior backend engineer                                                  |
| **Role / stage**       | Platform team at a fictional 200-person e-commerce company (Series C)                    |
| **Monthly LLM spend**  | _Illustrative:_ ~$9,000/month across three product teams                                 |
| **Models / providers** | Mixed OpenAI and Anthropic via an internal gateway; one team on a mid-tier Mistral model |

**Q: What's already in place to control cost?**
"We built a gateway last year — retries, rate limiting, per-team keys. Prompt caching we turned on for the search assistant and it cut that line noticeably. Routing we argued about for a month and then didn't ship."

**Q: Why not?**
"Every router adds a hop. The search assistant has a p95 budget and product will not give us 300 milliseconds for a classifier. Your tool assumes routing is free. It isn't."

**Q: Would you trust TokenWise's numbers?**
"I'd check two things: does it know caching only applies above a minimum prefix length, and does it double-count batch and cache discounts? If either is wrong I close the tab. If they're right, I'd use it to settle arguments with product."

**Illustrative quotes**

> "Routing we argued about for a month and then didn't ship."
> "Your tool assumes routing is free. It isn't."
> "I'd use it to settle arguments with product."

- **Problems:** cost is spread across teams with no single owner; latency constraints veto some savings levers.
- **Existing practice:** gateway with per-team keys, prompt caching on one service, usage dashboards.
- **Trust in estimates:** conditional — would audit the calculation trace before believing anything.
- **Most surprising (illustrative):** the tool's best use might be internal persuasion, not personal discovery.
- **Hypothesis to test:** a per-line latency-sensitivity flag that turns routing off or adds a latency warning, plus a prominent link to the calculation trace for skeptical engineers.

---

## How to use this before the real calls

1. Notice the follow-ups that produced the best answers: "What did you do?", "Why not?". Ask about **past behaviour**, not hypotheticals.
2. Every example contains a challenge to an assumption TokenWise makes (benchmarks transfer, savings beat predictability, routing is free). Listen for whether real people raise the same ones, or different ones.
3. Don't expect real participants to say anything like this. If real answers contradict these examples, the real answers win.
