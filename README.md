# time-master

> **Peter Drucker**, *[The Effective Executive: The Definitive Guide to Getting the Right Things Done](https://www.harpercollins.com/products/the-effective-executive-peter-f-drucker?variant=32130829975714)*（常見中譯《成效管理》）談時間有一句核心判斷：
>
> *“Time is the scarcest resource, and unless it is managed, nothing else can be managed.”*  
> （時間是最稀缺的資源；若不管理時間，其他什麼也管理不了。）
>
> 杜拉克在書裡主張：成效不是「更忙」，而是**先知道時間實際花在何處**，再**刪減浪費**、把可自由運用的時間**集中**在少數能創造貢獻與成果的事上。`time-master` 試圖把這條路做成你可長期保存的純文字流程——**日誌留下證據**、**週報與杜拉克式提問**對齊事實、**OKR** 對齊季度／年度貢獻、**Top 5** 讓「今天該做對哪幾件事」不被分頁與通知淹沒。

**In one line (English):** Drucker says you cannot manage anything else until you manage time; this repo is a plain-text loop—**log → weekly reflection → OKRs → Top 5**—so your time and attention leave a durable trail instead of vanishing into tabs and chat.

> Your personal operating system, in plain text. Daily log → weekly Drucker report → quarterly + annual OKR. CLI + web dashboard.

`time-master` is the open-source extract of "moving my life into Cursor": a single CLI (`tm`) that you can drive from your terminal, **Cursor**, **Claude Code**, or **Antigravity**. It writes everything as plain text under `data/`, pushes Top 5 reminders via **Telegram**, and ships a tiny **web dashboard** so you can browse what you did on every past day.

### Purpose (English)

`time-master` is a **personal operating system in plain text**: capture what you did, roll it into **weekly** Drucker-style reflection, connect it to **quarterly and annual OKRs**, and keep **Top 5** priorities visible. The same workflow runs from the shell or from AI-assisted editors via optional **skill packs**, so your process stays in one place instead of scattered across apps.

### Problems this solves (English)

- **No durable trail** — Work disappears from chat and browser tabs; you need append-only logs and weekly rollups you can grep and archive.
- **Vendor-heavy “second brains”** — Plain files under `data/` stay yours when tools change.
- **Optional intelligence** — Logging and weekly reports work **without API keys**; LLM steps (digest, Drucker coaching, OKR review) are additive when you set **OpenRouter**.
- **Weak follow-through** — **Telegram** pushes Top 5 and ad-hoc notifications so priorities do not die in a forgotten UI.
- **Hard to see the past** — A small **web dashboard** surfaces Today, history, week, OKR, and inbox without owning your data model.

### Technical architecture (English)

- **Monorepo** — npm **workspaces** at the repo root: `packages/cli` (the `tm` CLI) and `packages/web` (dashboard + API).
- **CLI** — Node **18+**, **ESM**, TypeScript executed via **tsx**; commands read/write under `data/` (JSONL logs, Markdown reports and inbox, JSON Top 5, OKR Markdown). Prompts live as Markdown under `packages/cli/src/prompts/` (e.g. `*.en.md` / `*.zh.md`).
- **Data flow** — `tm log` → `data/log/` · `tm fetch` (RSS / sources in `config/sources.yaml`) → `data/inbox/` · `tm weekly` → `data/reports/` · optional `tm digest` / `tm drucker` / `tm okr` with **OpenRouter** · `tm top5` / `tm notify` → **Telegram**.
- **Web** — **Vite** + **React** + **Tailwind** SPA (default dev UI port **5173**), proxied to an **Express** read API (default **5174**). Optional **write** paths and file-watch **activity** logs are gated by env (see below).
- **Integrations** — `integrations/` and `tm init --tool …` install skills/commands for **Cursor**, **Claude Code**, and **Antigravity**.
- **Automation** — `scripts/install-cron.sh` and `scripts/install-launchd.macos.sh` for scheduled weekly and related jobs.

### Environment variables (English)

Copy `.env.example` to `.env`. **All variables are optional** for basic logging and `tm weekly`; keys unlock LLM and Telegram features.

| Variable | Role |
| -------- | ---- |
| `OPENROUTER_API_KEY` | Enables `tm digest`, `tm drucker`, OKR review, and web-side AI helpers. |
| `OPENROUTER_MODEL` | Primary model (default `minimax/minimax-m2.7`). |
| `OPENROUTER_FALLBACK_MODEL` | Fallback on empty or error responses (default `google/gemma-4-31b-it`). |
| `TELEGRAM_BOT_TOKEN` | Bot token from **@BotFather**. |
| `TELEGRAM_CHAT_ID` | Destination chat for Top 5 and `tm notify`. |
| `TM_TZ` | IANA timezone for filenames and week boundaries (example: `Asia/Taipei`). |
| `TM_LANG` | Default CLI/UI language: `en` or `zh`. |
| `TM_DATA_DIR` | Override data root (default: `./data` from repo cwd). |
| `TM_WEB_WRITE` | Set to `1` to allow creating logs from the browser API (otherwise read-only). |
| `TM_ACTIVITY_WATCH` | Set to `0` or `false` to disable file-watch activity logging while the web stack runs. |
| `ACTIVITY_LOG_MACHINE_ID` | Optional suffix for activity log filenames instead of hostname. |
| `TM_WEB_PORT` | Frontend dev server port when using `tm web` (default **5173**). |
| `TM_API_PORT` | Express API port (default **5174**; Vite proxies to this). |

---

### 程式目的（中文）

`time-master` 是一套以**純文字**為核心的**個人作業系統**：把每天做的事記下來，彙整成**週報**與杜拉克式反思，再對齊**季／年 OKR**，並用 **Top 5** 抓住當下最重要的事。流程可在終端機執行，也可透過 **Cursor／Claude Code／Antigravity** 的 skill 驅動，避免工作流散落在不同 SaaS。

### 解決的問題（中文）

- **缺乏可回溯軌跡** — 對話與分頁一關就沒了；需要可追加的日誌與週彙整，方便搜尋與長期保存。
- **過度依賴封閉產品** — 資料落在 `data/` 的檔案上，換工具也不丟本體。
- **智慧化應為選配** — 紀錄與週報**不必**任何 API key；需要摘要、教練問句、OKR 檢視時再設定 **OpenRouter**。
- **執行力斷鏈** — 透過 **Telegram** 推播 Top 5 與自訂通知，減少「寫了但忘記看」。
- **難以總覽過去** — 輕量 **Web Dashboard** 呈現今日、歷史、週、OKR、收件匣，而不綁死資料格式。

### 技術架構（中文）

- **Monorepo** — 根目錄 npm **workspaces**：`packages/cli`（`tm` 指令列）、`packages/web`（儀表板與 API）。
- **CLI** — Node **18+**、**ESM**、TypeScript 經 **tsx** 執行；指令讀寫 `data/`（JSONL 日誌、Markdown 報告與 inbox、Top 5 的 JSON、OKR 的 Markdown）。提示詞為 `packages/cli/src/prompts/` 下的 Markdown（`*.en.md`／`*.zh.md`）。
- **資料流** — `tm log` → `data/log/` · `tm fetch`（`config/sources.yaml` 等來源）→ `data/inbox/` · `tm weekly` → `data/reports/` · 選用 `tm digest`／`tm drucker`／`tm okr` 經 **OpenRouter** · `tm top5`／`tm notify` → **Telegram**。
- **Web** — **Vite** + **React** + **Tailwind** 前端（預設 **5173**），API 為 **Express**（預設 **5174**，由 Vite 代理）。是否允許從瀏覽器寫入、是否監看檔案寫入 activity log，由環境變數控制（見下表）。
- **整合** — `integrations/` 與 `tm init --tool …` 安裝 **Cursor／Claude Code／Antigravity** 用的 skill／指令。
- **排程** — `scripts/install-cron.sh`、`scripts/install-launchd.macos.sh` 用於週期任務（例如週報）。

### 環境變數（中文）

請複製 `.env.example` 為 `.env`。**基本紀錄與週報不需任何金鑰**；填入變數後才啟用 LLM 與 Telegram。

| 變數 | 說明 |
| ---- | ---- |
| `OPENROUTER_API_KEY` | 啟用 `tm digest`、`tm drucker`、OKR review 與網頁端 AI 相關功能。 |
| `OPENROUTER_MODEL` | 主要模型（預設 `minimax/minimax-m2.7`）。 |
| `OPENROUTER_FALLBACK_MODEL` | 內容為空或錯誤時的備援模型（預設 `google/gemma-4-31b-it`）。 |
| `TELEGRAM_BOT_TOKEN` | 向 **@BotFather** 取得的 Bot token。 |
| `TELEGRAM_CHAT_ID` | Top 5 與 `tm notify` 的目標聊天室 ID。 |
| `TM_TZ` | IANA 時區，影響檔名日期與週界線（例：`Asia/Taipei`）。 |
| `TM_LANG` | 預設語系：`en` 或 `zh`。 |
| `TM_DATA_DIR` | 覆寫資料目錄（預設為目前工作目錄下的 `./data`）。 |
| `TM_WEB_WRITE` | 設為 `1` 才允許透過瀏覽器 API 建立日誌（否則唯讀）。 |
| `TM_ACTIVITY_WATCH` | 設為 `0` 或 `false` 可關閉 Web 執行時的檔案監看 activity 紀錄。 |
| `ACTIVITY_LOG_MACHINE_ID` | 選用；覆寫 activity 檔名中的機器識別（預設為主機名）。 |
| `TM_WEB_PORT` | `tm web` 時前端開發伺服器埠（預設 **5173**）。 |
| `TM_API_PORT` | Express API 埠（預設 **5174**；由 Vite 轉發）。 |

---

- **Daily log** — `tm log "shipped first prototype" --type code --tag tm`
- **Weekly report** — auto Sunday 18:00 (`tm weekly`)
- **Drucker coaching** — four questions on time / contribution / strengths / first things first (`tm drucker`)
- **Top 5 Things** — each morning the schedule runs `tm top5 generate` (LLM from log + inbox + OKR) then `tm top5 notify` to Telegram
- **OKR** — quarterly + annual review against your weekly reports (`tm okr quarter review`)
- **Web Dashboard** — Today / History / Week / OKR / Inbox (`tm web`)
- **AI tool integrations** — drop-in skills for **Cursor / Claude Code / Antigravity**

LLM calls go through **OpenRouter**. Default model: `minimax/minimax-m2.7`. Everything else (the log, the weekly aggregation, the web dashboard) works **without any keys**.

---

## Quick start (English)

Requirements: Node 18+, macOS or Linux.

```bash
git clone <this-repo> ~/time-master
cd ~/time-master
npm install

cp .env.example .env       # fill OPENROUTER_API_KEY / TELEGRAM_* if you have them

# 1) sanity — works without any keys
npx tm doctor
npx tm init --tool none
npx tm log "first smoke entry" --type code --tag smoke
npx tm weekly

# 2) with OpenRouter key (default model: minimax/minimax-m2.7)
npx tm fetch
npx tm digest
npx tm drucker

# 3) with Telegram
npx tm top5 set "Ship time-master v0.1" "Read 30 pages of Drucker" "Reply to investors"
npx tm top5 notify
npx tm notify "time-master is alive"

# 4) web dashboard — see what you did each day
npx tm web                 # opens http://localhost:5173
```

Install AI tool skills:

```bash
npx tm init --tool cursor       # Cursor   (.cursor/skills/*)
npx tm init --tool claude       # Claude Code (.claude/commands/*)
npx tm init --tool antigravity  # Antigravity (.antigravity/skills/*)
npx tm init --tool all          # all three
```

Schedule daily/weekly/quarterly automations:

```bash
bash scripts/install-cron.sh                 # any unix
bash scripts/install-launchd.macos.sh        # macOS preferred
```

---

## 中文 快速開始

需求：Node 18+，macOS 或 Linux。

```bash
git clone <this-repo> ~/time-master
cd ~/time-master
npm install
cp .env.example .env       # 填入 OPENROUTER_API_KEY / TELEGRAM_*（沒有也能跑）

# 1) 不用任何 key 也能跑
npx tm doctor
npx tm init --tool none
npx tm log "第一筆紀錄" --type code --tag smoke --lang zh
npx tm weekly --lang zh

# 2) 有 OpenRouter key（預設模型 minimax/minimax-m2.7）
npx tm digest --lang zh
npx tm drucker --lang zh

# 3) 接 Telegram
npx tm top5 set "上線 time-master v0.1" "讀 30 頁杜拉克" "回投資人訊息"
npx tm top5 notify

# 4) 開啟 Web Dashboard 看每天做了什麼
npx tm web
```

裝對應 AI 工具的 skill：

```bash
npx tm init --tool all   # Cursor / Claude Code / Antigravity 一次裝完
```

中文使用者建議在 `.env` 設 `TM_LANG=zh`、`TM_TZ=Asia/Taipei`，CLI 與 LLM 輸出會自動切換為繁體中文。

---

## How it works

```
External APIs ──┐
RSS / Twitter ──┼──► tm fetch ──► data/inbox/YYYY-MM-DD.md
Podcasts ───────┘                        │
                                          ▼
You ◄──► tm log ──► data/log/YYYY-MM-DD.jsonl
                                          │
                                          ▼
                Sunday 18:00 ─► tm weekly ─► data/reports/YYYY-Www.md
                                          │
                                          ▼
                            tm drucker ─► coaching + Top 5
                                          │
                       ┌──────────────────┴──────────────────┐
                       ▼                                     ▼
              Telegram (Top 5 + summary)         Web (Today / History / Week / OKR)
```

| Component   | Command                       | Output                                   |
| ----------- | ----------------------------- | ---------------------------------------- |
| Logging     | `tm log "..."`                | `data/log/YYYY-MM-DD.jsonl`              |
| Fetching    | `tm fetch`                    | `data/inbox/YYYY-MM-DD.md`               |
| Digesting   | `tm digest`                   | inbox file with `## Today's Highlights`  |
| Reporting   | `tm weekly`                   | `data/reports/YYYY-Www.md`               |
| Coaching    | `tm drucker`                  | `data/reports/YYYY-Www_drucker.md`       |
| Top 5       | `tm top5 set/show/generate/notify` | `data/top5/YYYY-MM-DD.json` (`source: ai` when LLM) |
| OKR         | `tm okr quarter init/review`  | `data/okr/YYYY-Q{1-4}.md`                |
| Notify      | `tm notify "..."`             | Telegram message (or file)               |
| Web         | `tm web`                      | http://localhost:5173                    |

---

## Repository layout

```
.
├── packages/cli/         # tm CLI (Node + TypeScript, ESM, ts-import via tsx)
├── packages/web/         # Vite + React + Tailwind dashboard + Express read-API
├── integrations/         # Cursor / Claude Code / Antigravity skill packs
├── scripts/              # install-cron.sh, install-launchd.macos.sh, …
├── templates/            # OKR templates, example log
├── config/sources.yaml   # default RSS/Nitter URLs for `tm fetch`
├── docs/                 # quickstart, telegram-setup, openrouter-setup, …
└── data/                 # your logs/reports/OKRs (gitignored)
```

---

## Documentation

- [docs/quickstart.md](docs/quickstart.md) — 5-minute walkthrough
- [docs/openrouter-setup.md](docs/openrouter-setup.md) — get a key, choose a model
- [docs/telegram-setup.md](docs/telegram-setup.md) — bot token + chat id
- [docs/cron-schedule.md](docs/cron-schedule.md) — what runs when
- [docs/tool-integrations.md](docs/tool-integrations.md) — Cursor / Claude / Antigravity
- [docs/web-dashboard.md](docs/web-dashboard.md) — pages and shortcuts

---

## Philosophy

> Self-management is the revolution of knowledge work. — Peter Drucker

The tool is small on purpose. The point is the four questions every Sunday, not the dashboard. Plain text means you keep your data when the tools change. Skills mean the same logic works in every editor you already use.

MIT licensed. Contributions welcome.
