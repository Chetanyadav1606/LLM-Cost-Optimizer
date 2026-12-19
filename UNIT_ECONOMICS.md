# UNIT ECONOMICS

> **Pre-interview draft (2026-12-19).** Every input below is a stated assumption, not data. Meterline is fictional, so its margins and contract terms are invented for this exercise and labelled as such. Replace them with real figures as soon as they exist.

## What a Meterline customer is worth

**Assumptions:**

- A customer who comes through TokenWise spends **$15,000/month** at list price on LLM APIs (the middle of the $2k–$50k target band in GTM.md, weighted toward the larger accounts that tick "I'd like a call").
- Meterline sells at **20% off list** (the brief's figure), so the customer pays $12,000/month.
- Meterline buys committed capacity at **28% off list** (assumption), so its gross margin is 8% of list: **$1,200/month**, or 10% of revenue.
- Contracts are 12 months; **70%** of customers renew once (assumption), so expected lifetime is 12 + 0.7 × 12 = **20.4 months**.

**Gross profit per customer** = $1,200 × 20.4 ≈ **$24,500**.

Two effects work against this, and the model assumes they cancel. TokenWise's own advice may shrink the customer's spend first: the sample report shows 96% savings from model choice alone, so a $15k bill could become a few hundred dollars, which is why the band assumption matters. On the other hand, spend tends to grow as LLM features ship.

## CAC by channel

Assumption: an hour of founder time costs $100.

| Channel (from GTM.md)             | Cost per month     | Reports | Saves (25%)        | Calls (10% of saves) | Customers (25% of calls) | CAC    |
| --------------------------------- | ------------------ | ------- | ------------------ | -------------------- | ------------------------ | ------ |
| Direct network sends              | 10 h = $1,000      | 40      | 10                 | 1                    | 0.25                     | $4,000 |
| Show HN + content                 | 15 h = $1,500      | 400     | 100                | 10                   | 2.5                      | $600   |
| Community answers                 | 20 h = $2,000      | 120     | 30                 | 3                    | 0.75                     | $2,700 |
| Meterline sales attaching reports | 5 h tooling = $500 | 60      | 60 (already known) | 12                   | 3                        | $170   |

The **blended CAC is about $760** ($5,000 for 6.5 customers). Against $24,500 of lifetime gross profit, that is roughly a **32:1** LTV:CAC ratio. That figure is suspiciously good, which mostly means the conversion assumptions are the thing to test, not the channels.

## Conversion needed

Funnel: **report → save (email) → call → paying customer.**

To make the content channel pay back within 3 months, it has to return $1,500 × 3 = $4,500 in gross profit, which takes 3.75 months of one customer's margin. So one customer from that channel every 3–4 months is enough. With 400 reports a month, that means **report → paying ≥ 0.07%**. My assumed funnel (25% × 10% × 25% = 0.6%) clears that by about 8×. Even if every step is half as good (12.5% × 5% × 12.5% = 0.08%), it still just clears.

**The number to watch is call → paying.** It is the step furthest from TokenWise's control and the least known.

## What must be true for $1M ARR in 18 months

ARR here means Meterline revenue attributable to TokenWise. At $144k/year of revenue per customer, $1M ARR needs only **7 active customers**. That bar is low because resold spend counts as revenue. The stricter test is **$1M of gross profit**, which at $14.4k/year per customer needs **70 customers**. The plan below uses the stricter version:

- 70 customers active at month 18. Allowing for churn, that means about **85 won**, or ~5 per month.
- At 0.6% report → paying, that is **~830 reports a month**, about 28 a day: roughly twice the content channel's assumed output, sustained.
- Or the Meterline sales channel attaches reports to **20 quotes a month** at a 25% close rate.

So $1M of gross profit is plausible only if the sales-attached channel works. Content alone gets to about half.

**Three things that must hold:**

1. Target customers really spend about $15k/month _after_ following TokenWise's own advice.
2. Call → paying is at least 25%.
3. Meterline can actually buy capacity at the assumed 28% off, leaving it 8 points of margin.

Each one is a question for the customer conversations or for Meterline.
