# OpenRouter setup

`tm digest`, `tm drucker`, and `tm okr review` call an LLM through OpenRouter. The other commands (`tm log`, `tm weekly`, `tm top5`, `tm web`) work without any key.

## Get a key

1. Sign up at https://openrouter.ai/
2. **Keys** → **Create API key** → copy.
3. Put it in `.env`:

```bash
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_MODEL=minimax/minimax-m2.7
OPENROUTER_FALLBACK_MODEL=google/gemma-4-31b-it
```

## Models

- **Default:** `minimax/minimax-m2.7` — cheap, fast, good at structured outputs.
- **Fallback:** any model from the OpenRouter catalog. Used automatically when the primary returns empty content or 5xx.
- **Override per run:** edit `.env` `OPENROUTER_MODEL=` or set the env var inline:

```bash
OPENROUTER_MODEL=anthropic/claude-3-5-sonnet-20241022 npx tm drucker
```

## Cost

Each `tm digest` is ~1-3 K input tokens, `tm drucker` ~3-8 K. With MiniMax 2.7 default pricing this is well under USD $0.01 per call.

## Audit

Token usage per call is appended to `data/reports/openrouter_usage_log.jsonl` (planned — currently logged only via OpenAI SDK response if you wire it).
