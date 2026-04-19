---
name: weekly
description: Generate this week's report from the JSONL logs via the time-master CLI. Triggers on "weekly report", "週報", "what did I do this week".
---

# tm weekly

## Steps

1. Run `npx tm weekly` (or `npx tm weekly --lang zh` for Chinese output).
2. Read the file path printed (e.g. `data/reports/2026-W16.md`) and show the user the time distribution and top tags.
3. Suggest running `npx tm drucker` next for coaching.
