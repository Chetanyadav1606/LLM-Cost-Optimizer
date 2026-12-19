# Simulated interview examples (practice material)

> **⚠ SIMULATED EXAMPLES — NOT CUSTOMER INTERVIEWS**
>
> Everything on this page is **fictional**: the participants, their companies, every dollar figure, every quote and every reaction. No conversation took place and nobody used TokenWise. This is not evidence and must not be cited in GTM.md, UNIT_ECONOMICS.md, METRICS.md or anywhere else.
>
> **Purpose:** rehearse the interview guide, practise follow-up questions, and list the assumptions that real interviews could disprove. Real interviews are recorded separately in [CUSTOMER_CONVERSATIONS.md](../../CUSTOMER_CONVERSATIONS.md).

How to read each example: **dialogue** is what the fictional participant "says". Everything after the dialogue (observations, objections, opportunities, assumptions) is the **interviewer's interpretation**, and it is labelled as such.

---

## Example A — AI/ML developer (SIMULATED)

**Fictional profile:** "A.", ML engineer. Has been at the company about two years.
**Illustrative company context:** a fictional B2B analytics company, roughly 40 people, Series A. Customers get an AI-written weekly report on their data.
**Approximate monthly spend (hypothetical):** "somewhere around two and a half thousand, I'd have to check."
**Current setup (illustrative):** a frontier Anthropic model writes the reports, an OpenAI mini-tier model tags incoming data, and an open-weight model on Groq is used for experiments only.

### Dialogue

**Interviewer:** How did you end up on the model you use for the reports?

**A:** Um, so, we did a bake-off. Last spring, I think. Took maybe forty real reports, ran them through three models, and the PM and I just read them. Picked the one we liked.

**Interviewer:** How did you decide which you liked?

**A:** Gut feel, mostly? We had a rough checklist, like does it get the numbers right, does it make stuff up about trends. But it wasn't scored or anything. Nobody's touched it since.

**Interviewer:** Have you tried a cheaper model for any of it?

**A:** For the tagging, yeah, that was easy, because you can just measure accuracy against labels. For reports… we tried once. The cheaper one was fine on maybe eight out of ten. The other two said things like revenue "doubled" when it went up 30%. And that goes to a customer's exec, so.

**Interviewer:** What happened then?

**A:** We switched back the same week. Honestly, the bill isn't what keeps me up at night. A wrong number in a report is.

**Interviewer:** Suppose a tool showed you your real prompts run through both models side by side. Would you use that?

**A:** Maybe? I mean, I'd look at it. But I'd still need someone to read the outputs, and that's the expensive part, not running them. I'm not sure a tool fixes that. If it could flag numeric mismatches automatically, that's more interesting.

**Interviewer:** And the cheaper-model recommendation itself?

**A:** I'd probably ignore it for reports. For tagging I'd take it seriously.

### Interviewer's observations (illustrative)

- They have no repeatable way to evaluate generated reports; the original choice was made once and never revisited.
- Cost is visible to engineering, but a quality failure is visible to customers. Those two risks don't weigh the same.
- They answered differently for each workload, so "trust" isn't a single setting.

**Existing practices:** a cheap model for the measurable task; a one-off manual comparison; no prompt caching ("didn't know if our prompts were long enough").

**Concerns and objections:** benchmarks don't reflect their prompts; checking outputs takes human time; a cheaper model failed on numbers once before.

**Potential product opportunity (hypothesis):** next to a model switch for generative tasks, offer a downloadable side-by-side evaluation checklist, or simply warn that the recommendation needs checking on real prompts. Automated numeric-accuracy checks may matter more than side-by-side viewing.

**Assumptions a real interview must test:**

- Do teams with quality-sensitive outputs reject cross-tier switches outright, or would they test them?
- Is "needs human review" the real blocker, rather than a lack of tooling?
- Does a split recommendation (accept for classification, reject for generation) match how real teams decide?

---

## Example B — Startup founder / CTO (SIMULATED)

**Fictional profile:** "B.", technical co-founder; the only full-time engineer for most of last year.
**Illustrative company context:** a fictional pre-seed SaaS of about six people, building a customer-support copilot. Three paying customers.
**Approximate monthly spend (hypothetical):** unsure. "Like, five or six hundred now? It was way lower in the summer."
**Current setup (illustrative):** one OpenAI flagship model for everything. No gateway.

### Dialogue

**Interviewer:** Tell me about the last time the bill surprised you.

**B:** Oh, yeah. So we onboarded a new customer and they imported, I think, two years of old tickets. Our summarizer just… ran on all of it. Overnight.

**Interviewer:** How did you find out?

**B:** My co-founder, she has the company card. She sent me a screenshot with like four question marks. It was a few times our normal month. I don't remember the exact number. It wasn't going to kill us, but it was annoying.

**Interviewer:** What did you do?

**B:** Set a spending limit in the dashboard, and hooked up an alert to Slack. That took maybe twenty minutes. I didn't change models. I don't have time to re-test all the prompts.

**Interviewer:** Did you think about running that import differently?

**B:** Like how?

**Interviewer:** Anything. Slower, cheaper, in the background?

**B:** Hm. Not really. It just needed to be done by the next day. I guess it didn't need to be instant. I didn't think about it.

**Interviewer:** If a tool showed you could save, say, a third of your bill, what would you do?

**B:** At our size? Probably bookmark it. A third of six hundred bucks is real, but it's not my biggest problem. What I'd actually want to know is what this costs when we have twenty customers. Can I price my plans without losing money?

**Interviewer:** Would you add a tool for that?

**B:** Depends. I already log into like twelve dashboards. If it's one more login, probably not. If it's a spreadsheet I can look at once, sure.

### Interviewer's observations (illustrative)

- The trigger was a one-off spike from a single customer, not steady growth.
- What they wanted was predictability for pricing plans, not a lower average bill.
- The import job didn't need to be instant, but it didn't occur to them to batch it.
- They aren't sure of their own monthly spend. An estimate tool that asks for exact numbers might lose users like this one.

**Existing practices:** a spending limit, a Slack alert, no batching, no per-customer cost tracking.

**Concerns and objections:** no time to re-test prompts; tired of adding dashboards; savings at their size aren't a priority.

**Potential product opportunity (hypothesis):** a "what if usage grows ×N" view; flagging one-off imports and backfills as batch candidates; letting users enter ranges instead of exact numbers. The committed-capacity call is probably irrelevant at this stage.

**Assumptions a real interview must test:**

- Do early-stage founders care more about predictable cost than about savings?
- Do people know their monthly spend well enough to fill in the form?
- Would a founder at this stage ever book a Meterline call, or is this segment purely top-of-funnel?

---

## Example C — Backend engineer (SIMULATED)

**Fictional profile:** "C.", senior backend engineer on a platform team.
**Illustrative company context:** a fictional e-commerce company of around 200 people, Series C. Three product teams call LLMs.
**Approximate monthly spend (hypothetical):** "Nine-ish thousand total? But it's split by team, I only see ours properly."
**Current setup (illustrative):** OpenAI and Anthropic behind an internal gateway; one team uses a mid-tier Mistral model.

### Dialogue

**Interviewer:** What's already in place to control cost?

**C:** We built a gateway last year. Per-team API keys, retries, rate limits, usage logged to our metrics stack. And we turned on prompt caching for the search assistant. That helped on that one.

**Interviewer:** Any idea how much?

**C:** Not off the top of my head. Noticeably. The system prompt is long and it's the same every time, so it was kind of a no-brainer.

**Interviewer:** What about routing simple requests to a smaller model?

**C:** We argued about it for about a month. Didn't ship it.

**Interviewer:** Why not?

**C:** Latency. The search assistant has a p95 budget, and adding a classifier in front adds a hop. Even if it's fast, it's another thing that can time out. And when it routes wrong, someone has to debug why. Product wasn't willing to trade that for the savings.

**Interviewer:** What about batch?

**C:** For nightly stuff, maybe. Catalog enrichment. But that team's on Mistral, and I'm honestly not sure what batch looks like there.

**Interviewer:** If a tool estimated your savings, what would you check first?

**C:** Two things. Does it know caching only kicks in above some minimum prompt length? Lots of tools get that wrong. And does it stack batch and cache discounts when the provider doesn't allow that? If either is wrong I'd stop trusting the rest.

**Interviewer:** And if both are right?

**C:** Then… maybe I'd use it to argue with product. Something with a calculation I can show them. I wouldn't use it to make the decision, but to explain one.

### Interviewer's observations (illustrative)

- Latency and the risk of something breaking override cost for anything in front of users.
- They judge the tool by how it handles edge cases, not by the headline number.
- Cost is split across teams and nobody owns the total.
- They see the tool's value as a way to explain decisions internally, not to make them.

**Existing practices:** a gateway with per-team keys, prompt caching on one service, usage dashboards; routing tried and abandoned.

**Concerns and objections:** routing adds latency and new ways to fail; unclear batch support on some providers; distrust of savings arithmetic that ignores provider rules.

**Potential product opportunity (hypothesis):** a per-workload "latency-sensitive" flag that disables or warns on routing; a prominent link to the line-by-line calculation trace; showing explicitly when discounts are _not_ stacked and why.

**Assumptions a real interview must test:**

- Do engineering teams reject routing because of latency, or for other reasons?
- Would a calculation trace actually change whether an engineer trusts the numbers?
- Is "evidence for internal arguments" a real use case, or a polite way of saying "not for me"?

---

## Synthesis of the simulated examples (not findings)

> These are **questions to investigate**, drawn from fictional examples. They are not findings, validated insights, customer evidence or confirmed demand.

### Where the three fictional profiles disagree

| Topic                   | A (ML developer)                     | B (founder)              | C (backend engineer)                     |
| ----------------------- | ------------------------------------ | ------------------------ | ---------------------------------------- |
| What matters most       | Output quality                       | Predictable spend        | Latency and reliability                  |
| Reaction to the savings | Accepts for tagging, not for reports | Nice, but not a priority | Only after checking the maths            |
| Willingness to switch   | Low for generative tasks             | Low (no time to re-test) | Medium for background jobs, low for live |
| Value of the tool       | Unclear                              | Planning for growth      | Evidence for internal decisions          |

### Common problems worth investigating

- Model choices made once and never revisited.
- No one person owns the LLM bill (a co-founder holds the card; teams split spend).
- People not knowing their own monthly spend precisely.
- Background jobs that don't need instant results still run at full price.

### Product assumptions that could be disproved

1. That people will trust a cheaper model because it scores well on public benchmarks.
2. That savings are the main motivation, rather than predictability, quality or latency.
3. That routing is a low-cost lever; for live, user-facing traffic it may be the most resisted.
4. That users can supply accurate token and request numbers.
5. That a high savings number leads to a Meterline call.

### Questions to prioritize in real conversations

1. "Walk me through the last time you changed the model behind a feature. What made you do it, and what did you check?"
2. "Do you know roughly what you spent last month? Where would you look?"
3. "Tell me about the last time the bill surprised you. What did you change afterwards?"
4. "Is there anything you run that doesn't need an instant answer?"
5. "What would make you not believe a savings estimate?"

### Features that are hypotheses only

All of these are untested ideas. None should be built on the strength of this page alone:

- Side-by-side evaluation with your own prompts.
- A "what if usage grows ×N" scenario.
- Range inputs for users who don't know their exact numbers.
- A "latency-sensitive" flag that changes routing advice.
- More prominent calculation traces and discount-stacking explanations.

---

## Practice tips

- Ask about **what people did**, not what they would do. The most useful follow-ups above were "What did you do?", "How did you find out?" and "Why not?"
- Let silences happen. Don't fill them with a pitch.
- If a real participant contradicts these examples, the real participant wins. These examples are meant to be wrong in places.
