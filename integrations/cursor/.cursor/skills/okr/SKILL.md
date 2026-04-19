---
name: okr
description: Initialise / show / review quarterly + annual OKRs. Triggers on "OKR", "季 OKR", "年度 OKR", "review my OKR".
---

# tm okr

## Steps

- "Start this quarter's OKR" → `npx tm okr quarter init`, then open `data/okr/<YYYY-Qn>.md` and ask the user to fill in the Os/KRs.
- "Show OKR" → `npx tm okr quarter show` (or `year`).
- "Review OKR" → `npx tm okr quarter review --notify` (uses LLM to score every KR against this quarter's weekly reports).

## Tips

- Annual: `npx tm okr year init|show|review`.
- Specific period: pass `2026-Q2` or `2026-Y` as last arg.
