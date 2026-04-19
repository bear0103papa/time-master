---
name: digest
description: Triage today's inbox into 3 must-reads / 5 to-save / drop. Triggers on "digest my inbox", "今日精華", "整理 inbox".
---

# tm digest

## Steps

1. If `data/inbox/<today>.md` doesn't exist, suggest running `npx tm fetch` first.
2. Run `npx tm digest` (add `--lang zh` for Chinese).
3. Read the user the new `## Today's Highlights` block written at the top of the inbox file.
