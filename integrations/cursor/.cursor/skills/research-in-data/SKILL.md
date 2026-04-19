---
name: research-in-data
description: >-
  Routes all user research deliverables and research-side artifacts under the
  repo `data/` tree (default `data/Work/`). Use when the user asks for research,
  研究, 調查, 整理筆記, reports, markdown notes, 產出 MD, 資料蒐集, or any
  non-code documentation produced from investigation.
---

# Research stays under `data/`

## Rule

For this repository, **anything that counts as a user “research” outcome or research working material** must live **only** under **`data/`**—not project root, not `packages/`, not `src/`, unless the user explicitly asks to wire research into application code.

## Default locations

| Kind of output | Path |
|----------------|------|
| Standalone notes, reports, `.md`, drafts | **`data/Work/`** |
| Time-master activity logs (existing convention) | `data/log/` |
| Other structured app data the project already uses | Keep using existing `data/*` subfolders |

Create `data/Work/` if missing before writing files there.

## What counts as “research” (covered)

- Markdown / text reports, comparisons, “懶人包”, investment or topic notes  
- Downloaded or saved reference snippets, CSV/JSON **collected for the user’s study** (not app runtime config)  
- Renames, moves, splits, or merges of the above  

## Exceptions (allowed outside `data/`)

- **Application or library code** changes when the user wants research *implemented* in the product—still place **design notes / copy-paste research** under `data/Work/` if any.  
- Files the toolchain **requires** elsewhere (e.g. `package.json`)—only when truly necessary; do not stash research prose there.

## Agent workflow

1. If the task is research or documentation-only → **write or move files under `data/`** (prefer `data/Work/`).  
2. If a file was created outside `data/` by mistake → **move** it into `data/Work/` and tell the user the new path.  
3. In replies, cite paths as full repo-relative paths (e.g. `data/Work/topic.md`).

## One-line summary

**Research in → `data/`; default folder → `data/Work/`.**
