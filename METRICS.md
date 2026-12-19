# METRICS

> **Draft (2026-12-19).** Instrumentation below is planned, not yet built, except where marked _(exists)_.

## North Star: sourced reports that someone chose to keep

The North Star is the number of **completed reports per week that were saved (email given) or shared (link copied, opened by someone else, or posted)**.

It beats raw report count for two reasons:

- A report someone keeps or forwards is a report they believed. Believed numbers are the whole product, because a cost tool nobody trusts is worthless.
- It is the moment that creates Meterline value: a saved report is a lead, and a shared report is the next acquisition.

DAU is meaningless here. People check their LLM bill monthly, not daily.

## Three input metrics

1. **Completion rate:** reports calculated ÷ visitors to `/analyze`. This measures whether the input form (or the AI reader) is too much work. Current proxy: `reports` rows ÷ page views _(the reports table exists)_.
2. **AI reader acceptance:** the share of AI-proposed lines that are calculated with no more than one field edited. Low acceptance means the prompt or the model is wrong. High acceptance with low completion means the form is still the bottleneck.
3. **Save-or-share rate:** reports saved or shared ÷ reports completed. This measures whether the results are credible and useful enough to keep. Split it by savings band (under $50, $50–$1,000, over $1,000): the bands get different calls to action, so they should be judged separately.

## What I'd instrument first

Privacy-friendly server-side events, with no third-party scripts (the CSP forbids them anyway):

- `report_created` _(exists as a `reports` row with a timestamp)_
- `lead_saved` with `kind` and `wantsCall` _(exists as a `leads` row)_
- `intake_used` / `intake_failed{reason}` _(the LLM budget ledger exists; per-reason counts do not)_
- `share_link_copied` and `public_report_viewed` (excluding the creator's own first view)
- `ai_line_edited_fields` (count of fields edited before calculating)

A weekly SQL query over these tables is enough for the first month; a dashboard comes later.

## When the numbers say "change direction"

- **Completion below 30%** after 200 visitors to `/analyze`: the input flow is the problem. Make the AI reader the default path, cut fields, or offer usage-CSV import (a planned bonus feature).
- **Save-or-share below 10%** after 100 completed reports: the results aren't trusted or aren't useful. Interview five people who completed but didn't save before building anything else.
- **Over $1k/month savings in fewer than 5% of reports:** the target market spends less than assumed, so the Meterline call-to-action rarely fires. Revisit who GTM targets before optimising the funnel.
