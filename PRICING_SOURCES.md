# PRICING_SOURCES

Every price the cost engine uses, with the official page it came from and the date it was checked. Generated from [`data/pricing/`](data/pricing/) by `npm run docs:pricing`; do not edit by hand.

All prices are USD per 1M tokens, standard tier, shortest context tier. Rules applied where a provider's docs were incomplete (never in our favour):

- No published cached-input price: caching is treated as **unsupported** for that model.
- Batch + caching combination not documented: treated as **not stacking**.
- A documented range (e.g. a minimum cacheable prefix of 128–1024 tokens): the **least favourable** end is used.

## OpenAI

- GPT-6.3 Astra (`gpt-6.3-astra`, flagship): input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prompt caching: write $10.00 / read $0.40 per 1M tokens (minimum prefix 1024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-19
  - Batch: input $4.00 / output $20.00 per 1M tokens (stacks with caching) — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- GPT-6.2 Sol (`gpt-6.2-sol`, mid): input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prompt caching: write $2.50 / read $0.10 per 1M tokens (minimum prefix 1024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-19
  - Batch: input $1.00 / output $5.00 per 1M tokens (stacks with caching) — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- GPT-6 Luna (`gpt-6-luna`, small): input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens (minimum prefix 1024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-19
  - Batch: input $0.05 / output $0.25 per 1M tokens (stacks with caching) — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- GPT-6.1 Terra (`gpt-6.1-terra`, mid): input $1.00 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
  - Prompt caching: write $1.25 / read $0.05 per 1M tokens (minimum prefix 1024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-19
  - Batch: input $0.50 / output $2.50 per 1M tokens (stacks with caching) — https://developers.openai.com/api/docs/pricing — checked 2026-12-19

## Anthropic

- Claude Fable 5.2 (`claude-fable-5-2`, flagship): input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
  - Prompt caching: write $10 / read $0.20 per 1M tokens (minimum prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-19
  - Batch: input $4 / output $20 per 1M tokens (stacks with caching) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Sonnet 5.5 (`claude-sonnet-5-5`, mid): input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
  - Prompt caching: write $2.50 / read $0.10 per 1M tokens (minimum prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-19
  - Batch: input $1 / output $5 per 1M tokens (stacks with caching) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 5.5 (`claude-haiku-5-5`, small): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens (minimum prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-19
  - Batch: input $0.05 / output $0.25 per 1M tokens (stacks with caching) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Opus 5.5 (`claude-opus-5-5`, flagship): input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
  - Prompt caching: write $5 / read $0.20 per 1M tokens (minimum prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-19
  - Batch: input $2 / output $10 per 1M tokens (stacks with caching) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19

## Google Gemini API

- Gemini 4 Carbon (`gemini-4-carbon`, flagship): input $4.00 / output $20.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Prompt caching: write no write charge / read $0.20 per 1M tokens (minimum prefix 4096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-19
  - Batch: input $2.00 / output $10.00 per 1M tokens (stacks with caching) — https://aistudio.google.com/docs/caching — checked 2026-12-19
- Gemini 4 Neon (`gemini-4-neon`, mid): input $3.00 / output $15.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Prompt caching: write no write charge / read $0.15 per 1M tokens (minimum prefix 4096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-19
  - Batch: input $1.50 / output $7.50 per 1M tokens (stacks with caching) — https://aistudio.google.com/docs/caching — checked 2026-12-19
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`, small): input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-19
  - Prompt caching: write no write charge / read $0.03 per 1M tokens (minimum prefix 4096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-19
  - Batch: input $0.15 / output $1.25 per 1M tokens (stacks with caching) — https://aistudio.google.com/docs/pricing — checked 2026-12-19

## Mistral AI

> Batch prices are not published per model; they are computed from the documented 50% batch discount.

- Mistral Large 4 (`mistral-large-4-0`, flagship): input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
  - Prompt caching: write no write charge / read $0.07 per 1M tokens (minimum prefix 64 tokens) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-19
  - Batch: input $0.35 / output $1.05 per 1M tokens (not combined with caching) — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-19
- Mistral Small 4 (`mistral-small-2603`, mid): input $0.15 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
  - Prompt caching: not applied — Treated as unsupported: no cached-input price is published for this model. Pricing table shows '-' for cached input. Caching doc says cached tokens billed at '10% of the standard input price, unless the pricing page lists a different cached input price' — if that applies, read would be 0.015, but unconfirmed.
  - Batch: input $0.075 / output $0.3 per 1M tokens (not combined with caching) — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-19
- Ministral 3 (3B) (`ministral-3b-2512`, small): input $0.1 / output $0.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
  - Prompt caching: not applied — Treated as unsupported: no cached-input price is published for this model. Pricing table shows '-' for cached input; support unconfirmed.
  - Batch: input $0.05 / output $0.05 per 1M tokens (not combined with caching) — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-19

## DeepSeek

> DeepSeek lists only two models, so there is no mid-tier option. Prices are the published peak-hour rates (01:00-04:00 and 06:00-10:00 UTC, Mon-Fri); off-peak is half price. Peak is used as the list price.

- DeepSeek V4 Pro (`deepseek-v4-pro`, flagship): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
  - Prompt caching: write no write charge / read $0.044 per 1M tokens (minimum prefix not documented) — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-19
  - Batch: not available — No batch API mentioned on pricing or caching pages; off-peak discount is the closest equivalent.
- DeepSeek Flash (`deepseek-flash`, small): input $0.3 / output $1.2 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
  - Prompt caching: write no write charge / read $0.006 per 1M tokens (minimum prefix not documented) — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-19
  - Batch: not available — No batch API documented.

## Groq (hosted open-weight)

> Groq hosts open-weight models. The only priced mid-size model is in Preview; GA Llama models are 'contact sales' with no public price, so they are not included.

- GPT-OSS 120B (Groq) (`openai/gpt-oss-120b`, flagship): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-120b — checked 2026-12-19
  - Prompt caching: write no write charge / read $0.17 per 1M tokens (minimum prefix 1024 tokens) — https://console.groq.com/docs/prompt-caching — checked 2026-12-19
  - Batch: input $0.165 / output $0.355 per 1M tokens (not combined with caching) — https://console.groq.com/docs/batch — checked 2026-12-19
- Qwen3.8 27B (Preview) (`qwen/qwen3.8-27b`, mid): input $0.80 / output $4.00 per 1M tokens — https://console.groq.com/docs/model/qwen/qwen3.8-27b — checked 2026-12-19
  - Prompt caching: not applied — Treated as unsupported: no cached-input price is published for this model. Caching 'currently only supported for' gpt-oss-20b, gpt-oss-120b, gpt-oss-safeguard-20b.
  - Batch: not available — Not in batch doc's supported chat-model list.
- GPT-OSS 20B (Groq) (`openai/gpt-oss-20b`, small): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-20b — checked 2026-12-19
  - Prompt caching: write no write charge / read $0.09 per 1M tokens (minimum prefix 1024 tokens) — https://console.groq.com/docs/prompt-caching — checked 2026-12-19
  - Batch: input $0.085 / output $0.18 per 1M tokens (not combined with caching) — https://console.groq.com/docs/batch — checked 2026-12-19
