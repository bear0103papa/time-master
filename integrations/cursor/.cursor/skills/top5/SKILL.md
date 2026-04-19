---
name: top5
description: Set / show / push today's Top 5 Things. Triggers on "Top 5", "今日 Top 5", "push my Top 5", "推 Top 5".
---

# tm top5

## Steps

- "Set Top 5" → `npx tm top5 set "<a>" "<b>" "<c>" "<d>" "<e>"`.
- "Show Top 5" → `npx tm top5 show` (defaults to today; or pass YYYY-MM-DD).
- "Push to Telegram" → `npx tm top5 notify`.

If user only gives 3 or 4, set fewer — that's fine.
