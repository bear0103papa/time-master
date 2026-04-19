---
description: Append a one-line activity log via time-master CLI.
argument-hint: <free-form note about what you just did>
---

Take the user's argument as the activity note. Infer:

1. `--type` from `meeting | read | code | think | admin | break | other`.
2. One or two short `--tag`s from the wording.

Then run:

```
npx tm log "<note>" --type <T> --tag <tag1>,<tag2>
```

Append `--lang zh` if the user wrote in Chinese.

Reply with one line: `logged: <type> #<tag>`.
