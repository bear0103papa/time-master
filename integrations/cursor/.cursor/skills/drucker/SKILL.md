---
name: drucker
description: Run Drucker's four questions over this week's report. Triggers on "Drucker", "杜拉克", "weekly coaching", "review my week honestly".
---

# tm drucker

## Steps

1. If no weekly report exists yet, run `npx tm weekly` first.
2. Run `npx tm drucker` (`--notify` to also push to Telegram, `--lang zh` for Chinese).
3. Open `data/reports/<week>_drucker.md` and read the user the four answers + Coach's note.
4. Top 5 of the week is auto-saved to `data/top5/<today>.json` — surface it.
