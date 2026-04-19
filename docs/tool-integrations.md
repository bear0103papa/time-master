# Tool integrations — Cursor / Claude Code / Antigravity

All three call the same `npx tm` CLI. Pick your tool and run:

```bash
npx tm init --tool cursor       # → .cursor/rules + .cursor/skills
npx tm init --tool claude       # → CLAUDE.md + .claude/commands
npx tm init --tool antigravity  # → AGENTS.md + .antigravity/skills
npx tm init --tool all          # all three
```

## Trigger keywords (any language)

| Intent                | Triggers                                              | Maps to                                |
| --------------------- | ----------------------------------------------------- | -------------------------------------- |
| Log activity          | "log this", "記一筆", "shipped", "剛開完會"             | `npx tm log "..." --type T --tag X`    |
| Weekly report         | "weekly report", "週報"                                | `npx tm weekly`                        |
| Drucker coaching      | "Drucker", "杜拉克週報"                                 | `npx tm drucker`                       |
| Inbox digest          | "digest my inbox", "今日精華"                           | `npx tm digest`                        |
| Top 5 today           | "Top 5", "今日 Top 5"                                   | `npx tm top5 set | show | notify`      |
| OKR review            | "OKR review", "季 OKR"                                  | `npx tm okr quarter review --notify`   |
| Push to Telegram      | "send to Telegram", "推 Telegram"                       | `npx tm notify "..."`                  |

## Cursor

- `.cursor/rules/time-master.mdc` — always-on rule pointing your AI at the CLI.
- `.cursor/skills/{log,digest,weekly,drucker,top5,okr}/SKILL.md` — explicit skill files.

## Claude Code

- `CLAUDE.md` — project rules.
- `.claude/commands/{tm-log,tm-weekly,tm-drucker,tm-top5,tm-okr}.md` — slash commands.

Use them with `/tm-log shipped first prototype` etc.

## Antigravity

- `AGENTS.md` + `.antigravity/skills/tm-*.md`.

## Why thin?

The core logic lives in **one** place — `packages/cli`. Every integration is a 5–20 line file telling the AI when to call which `npx tm` subcommand. No drift, no duplicate prompts.
