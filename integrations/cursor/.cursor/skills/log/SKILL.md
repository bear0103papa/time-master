---
name: log
description: Append a one-line activity entry to today's JSONL via the time-master CLI. Triggers on "log this", "記一筆", "just had a meeting with X", "剛開完會", "讀完 X 篇文章", "shipped X".
---

# tm log

## What this does

Calls `npx tm log "<note>" --type <T> --tag <tag>`, which appends one JSON line to `data/log/YYYY-MM-DD.jsonl`.

## Steps

1. Read the user's sentence; extract the **note** (verbatim or lightly cleaned).
2. Infer **type** from these allowed values: `meeting | read | code | think | admin | break | other`.
3. Infer one or two **tag**s (short, lowercase, e.g. `tsmc`, `ai`, `ops`, `family`).
4. Run shell: `npx tm log "<note>" --type <T> --tag <t1>,<t2>` (add `--lang zh` if user speaks Chinese).
5. Reply with one short line: `logged: <type> #<tag>`.

## Examples

- User: "Met with X Co. CFO about Q1 numbers"
  → `npx tm log "Met with X Co. CFO about Q1 numbers" --type meeting --tag x-co`
- User: "看完 Karpathy 的 LLM 文章"
  → `npx tm log "看完 Karpathy 的 LLM 文章" --type read --tag ai,karpathy --lang zh`
