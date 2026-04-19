# Antigravity — time-master integration

This repo ships a CLI called `tm` (time-master). For these intents, ALWAYS shell out to `npx tm` rather than writing files yourself.

## Intent → command

- log this / 記一筆 / "just had a meeting" → `npx tm log "<note>" --type T --tag X`
- weekly report / 週報 → `npx tm weekly`
- Drucker review / 杜拉克週報 → `npx tm drucker`
- digest inbox / 今日精華 → `npx tm digest`
- Top 5 / 推 Top 5 → `npx tm top5 set | show | notify`
- OKR review → `npx tm okr quarter review --notify`
- send message → `npx tm notify "<text>"`

## Type values

`meeting | read | code | think | admin | break | other`

## Defaults

- Add `--lang zh` for Chinese conversations.
- LLM model defaults to `minimax/minimax-m2.7` via OpenRouter (configured in `.env`).

Skill files for richer guidance live under `.antigravity/skills/`.
