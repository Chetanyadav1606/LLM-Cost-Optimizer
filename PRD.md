# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## TokenWise — LLM Cost Intelligence & Optimization Platform

**Assignment:** Credex Web Development Intern Assignment 2026  
**Company context:** Meterline (fictional)  
**Document status:** Implementation baseline  
**Version:** 1.0

---

## 1. Product overview

TokenWise is a free, no-login-required web application that helps developers, founders, and engineering leaders understand and reduce their LLM API expenditure. A user describes one or more LLM workloads, manually or in plain English, reviews the extracted workload data, and receives a transparent cost analysis with defensible optimization recommendations.

The product is also a lead-generation asset for Meterline. Users see their results before being asked for an email. High-savings users may be offered a Meterline conversation; low-savings or already-efficient users receive an optional price-drop alert signup instead.

## 2. Problem statement

Teams frequently select one capable model at launch and continue sending every request to it. Simple classification, extraction, summarization, or routing tasks may therefore use unnecessarily expensive models. Teams may also overlook prompt caching, batch pricing, and workload routing. Finding the right alternative requires time-consuming research across model quality and provider pricing pages.

TokenWise makes this analysis accessible, understandable, and auditable.

## 3. Goals and success criteria

### Product goals
1. Deliver a useful cost estimate without requiring account creation.
2. Support multiple workload lines and six or more model providers.
3. Make cost calculations deterministic, explainable, and testable.
4. Use an LLM only to extract structured workload information from natural language.
5. Clearly show assumptions, source dates, trade-offs, and uncertainty.
6. Convert interested users into saved reports and qualified Meterline leads.
7. Provide public, privacy-safe report URLs that users can share.

### Assignment acceptance targets
- All six MVP feature groups work end to end.
- At least six providers are represented: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and one hosted open-weight provider such as Groq or Together.
- Each provider includes flagship, mid-tier, and smallest model options where reliable current data is available.
- Form state persists across reloads.
- LLM extraction is schema-validated and editable before calculation.
- Manual entry works when AI is disabled or unavailable.
- Every model price traces to an official provider pricing source and a checked date.
- Model tiers are documented with public benchmark, leaderboard, or provider documentation references.
- At least eight automated tests, including five cost-engine tests and two LLM-output validation tests.
- Deployed Lighthouse mobile targets: Performance >= 85, Accessibility >= 90, Best Practices >= 90.
- Daily LLM API spend cannot exceed $5.

## 4. Target users

### Primary persona — AI startup technical founder
- Company stage: pre-seed to Series A.
- Role: technical founder or CTO.
- Need: understand whether growing LLM usage is sustainable and identify practical savings.

### Secondary persona — AI application engineer
- Role: backend engineer, ML engineer, platform engineer.
- Need: compare models for task-specific workloads without manually researching every provider.

### Secondary persona — Engineering manager
- Role: engineering lead at a company with production LLM traffic.
- Need: communicate current spend, optimization opportunities, and trade-offs to stakeholders.

## 5. Core user journey

1. Visitor lands on the marketing page.
2. Visitor chooses manual workload entry or plain-English description.
3. If AI intake is used, the server extracts proposed workload lines.
4. The user reviews and edits all extracted values; inferred values are visibly marked.
5. The user runs the deterministic cost analysis.
6. Results show current spend, optimized spend, annualized savings, model alternatives, lever contributions, assumptions, and sources.
7. User can copy/share a public report URL.
8. User may save the report by entering an email after seeing the result.
9. High-savings users see a Meterline consultation CTA; low-savings users see an optional price-drop alert CTA.

## 6. Functional requirements

### FR-01: Workload input
Each workload line must capture:
- Current provider and model
- Requests per month
- Average input tokens per request
- Average output tokens per request
- Task type: chat, classification/extraction, summarization, code generation, RAG/Q&A, agentic/multi-step
- Quality requirement: must stay frontier, good enough is fine, cheapest that works
- Percentage of input tokens belonging to a repeated prefix eligible for caching
- Percentage of requests eligible for a batch delay of up to 24 hours

Users can add, edit, duplicate, and remove workload lines. Validate positive request counts and non-negative token counts; constrain percentages to 0–100. Persist draft state across reloads. Clearly explain token estimates and units.

### FR-02: Plain-English intake (required AI feature)
Provide a text area where a user can describe workloads in ordinary language. Submit the text to a server-side LLM endpoint. The model must return structured JSON matching a versioned schema. Validate on the server and again at the application boundary. Show extracted values for review and mark inferred/unknown values. Never silently treat guesses as confirmed facts. Missing values should remain unset or be represented as explicitly inferred with confidence/notes.

If the LLM request fails, times out, exceeds the spend cap, or returns invalid output, show a clear non-blocking message and allow manual entry. The app must work with AI disabled. Store the full prompt and output schema in `PROMPTS.md`.

### FR-03: Deterministic cost engine
For each workload line, calculate:
- Current monthly list-price cost.
- Eligible model downgrade options based on task type and quality requirement.
- Prompt caching savings using provider-specific cache write/read pricing and eligibility rules.
- Batch savings on eligible requests using documented provider batch pricing.
- Routing savings for an explicitly stated easy-request split between a small model and the current/recommended model.
- An additional Meterline committed-capacity scenario using the assignment's assumed flat 20% discount.

The engine must not use an LLM. It must expose calculation details and assumptions. Apply levers sequentially and avoid double counting. A recommended model replacement must be evaluated before calculating cache and batch savings on that selected model. Define whether levers are mutually exclusive or composable for each provider/model. Do not apply a lever where provider terms or pricing do not support it.

### FR-04: Results
Show:
- Current monthly spend
- Optimized monthly spend
- Monthly savings
- Annualized savings
- Per-workload current model/cost, recommendation, optimized cost, savings, and a one-sentence explanation
- Top three eligible model options per workload, with price, quality tier, and trade-off
- Contribution chart for downgrade, caching, batch, and routing
- Meterline 20%-discount scenario separately from baseline optimization
- Sources, checked dates, assumptions, and limitations

If estimated savings exceed $1,000/month, prominently explain the Meterline committed-capacity option. If savings are below $50/month or the stack is already efficient, say so honestly and offer a price-drop alert signup. Never fabricate savings or guarantee equivalent output quality.

### FR-05: Lead capture and persistence
After results are displayed, allow the user to save a report using email. Company name, role, and monthly LLM spend band are optional. Store records in a real backend. Send a transactional email containing the report URL using a provider such as Resend, Postmark, or SES.

Protect lead and AI endpoints with IP-based rate limits, input length limits, validation, bot/abuse controls as appropriate, and a hard $5/day LLM API spend ceiling. Explain behavior when the cap is reached. Do not expose private lead details through public report endpoints.

### FR-06: Shareable public report
Every completed report receives a unique, hard-to-guess public URL. The public view may show workload models, volumes, cost calculations, and savings, but must strip email and company-identifying lead information. Generate dynamic Open Graph metadata/image showing the savings figure and include Twitter/X card metadata. Public reports must be read-only and must not expose internal IDs, secrets, or private lead data.

## 7. Bonus scope (only after MVP acceptance)
- Capped live model spot-check using a user-provided prompt.
- CSV usage import for supported OpenAI or Anthropic exports.
- Price-change alerts for saved reports.
- Embeddable calculator widget.
- Product launch post or X thread.

Do not begin bonus features until the six MVP features, tests, security, and deployment are complete.

## 8. Non-functional requirements
- TypeScript-first implementation.
- Responsive mobile-first UI.
- Keyboard-accessible forms and controls; visible focus states; semantic labels.
- Fast initial load and optimized charts/assets.
- Server-side secrets only.
- Robust validation and actionable errors.
- Observable calculation inputs, outputs, and source versions.
- No mandatory login.
- Graceful degradation if AI/email services are unavailable.
- Avoid storing raw user workload text longer than needed unless the user explicitly saves the report.

## 9. UX and visual direction
Build a polished, credible developer-focused SaaS product, not a generic admin template.
- Visual tone: precise, calm, technical, trustworthy.
- Strong hierarchy for the savings headline and cost breakdown.
- Clear step-by-step workload builder.
- Plain-language explanations beside caching, batch, routing, and quality-tier controls.
- Distinguish confirmed user input from inferred AI values.
- Show source and checked date near pricing-dependent results.
- Accessible chart alternatives or data tables.
- Avoid fake testimonials, fake customer logos, fabricated benchmarks, or misleading precision.

## 10. Product analytics
North Star: number of completed, source-backed optimization reports that users choose to share or save.

Track:
- Landing-to-analysis conversion.
- Workload completion rate and number of lines per report.
- AI extraction success/fallback rate.
- Result-to-save/share conversion.
- High-savings report rate and consultation CTA conversion.
- Calculation errors, stale-price warnings, and API spend.

## 11. Out of scope
- Guaranteeing model output equivalence.
- Automatically migrating customer production traffic.
- Executing provider API requests on behalf of users in the MVP.
- User accounts, billing, or paid subscriptions.
- Using an LLM to calculate costs or invent benchmark rankings.
- Treating estimates as invoices or financial guarantees.

## 12. Risks and mitigations
| Risk | Mitigation |
|---|---|
| Pricing changes frequently | Store source URL, retrieval/check date, and version each price record; make updates easy. |
| Model quality varies by task | Document task-specific tiers and evidence; expose trade-offs and uncertainty. |
| Lever double-counting | Explicit sequential calculation pipeline and regression tests. |
| AI extraction hallucination | Schema validation, inferred markers, user review, manual fallback. |
| LLM cost abuse | IP rate limit, length cap, daily spend guard, timeout, kill switch. |
| Privacy leak through public URL | Separate public report DTO from private lead record; test redaction. |
| Misleading savings | Display assumptions, eligibility, source dates, and conservative estimates. |

## 13. Release acceptance checklist
- [ ] Manual multi-line workload flow works.
- [ ] AI intake works and schema failures fall back safely.
- [ ] Draft persists across reloads.
- [ ] Cost engine handles all supported levers without double counting.
- [ ] Model comparison and quality-tier evidence are visible.
- [ ] Results and contribution chart are accurate.
- [ ] Lead capture persists and email delivery is handled safely.
- [ ] Public report URL works and strips private fields.
- [ ] Dynamic OG metadata/image works.
- [ ] Rate limits and $5/day LLM cap are tested.
- [ ] Eight or more automated tests pass.
- [ ] CI runs lint, type-check, and tests.
- [ ] Lighthouse targets are met on deployed mobile URL.
- [ ] Required assignment documents are complete and truthful.
