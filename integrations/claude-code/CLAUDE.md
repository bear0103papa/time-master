# Claude Code — time-master integration

This repo includes a CLI called `tm` (time-master). For any of the following intents, **use `npx tm` instead of writing files yourself.**

## Intent → command

| User says (any language)                                    | Run                                              |
| ----------------------------------------------------------- | ------------------------------------------------ |
| "log this", "記一筆", "just had a meeting with X"            | `npx tm log "<note>" --type T --tag X`           |
| "weekly report", "週報", "what did I do this week"           | `npx tm weekly`                                  |
| "Drucker review", "杜拉克週報"                                | `npx tm drucker`                                 |
| "digest my inbox", "今日精華"                                 | `npx tm digest`                                  |
| "Top 5", "set Top 5", "推 Top 5"                              | `npx tm top5 set/show/notify`                    |
| "OKR review", "季 OKR"                                        | `npx tm okr quarter review --notify`             |
| "send to Telegram", "推 Telegram"                             | `npx tm notify "<text>"`                         |

## Type values for `tm log`

`meeting | read | code | think | admin | break | other`

## Defaults

- Append `--lang zh` whenever the user is writing in Chinese.
- For `tm log`, infer `type` and 1–2 `tag`s from the message.
- For LLM-driven commands (`digest`, `drucker`, `okr review`), the model defaults to `minimax/minimax-m2.7` via OpenRouter (set in `.env`).

## Slash commands

The companion `.claude/commands/*.md` files give explicit slash commands:

- `/tm-log <note>`
- `/tm-weekly`
- `/tm-drucker`
- `/tm-top5 <a> <b> <c> <d> <e>`
- `/tm-okr review`
