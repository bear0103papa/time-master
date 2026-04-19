# Quickstart

## English

```bash
git clone <this-repo> ~/time-master
cd ~/time-master
npm install
cp .env.example .env       # fill OPENROUTER_API_KEY / TELEGRAM_* if you have them

npx tm doctor              # 5-second sanity check
npx tm init --tool none    # creates data/ subdirs
npx tm log "first entry" --type code --tag smoke
npx tm weekly              # writes data/reports/<this week>.md

# Optional: with OpenRouter key (default model: minimax/minimax-m2.7)
npx tm fetch
npx tm digest
npx tm drucker

# Optional: web dashboard (Today / History / Week / OKR / Inbox)
npx tm web                 # http://localhost:5173
```

## 中文

```bash
git clone <this-repo> ~/time-master
cd ~/time-master
npm install
cp .env.example .env

npx tm doctor
npx tm init --tool none --lang zh
npx tm log "第一筆紀錄" --type code --tag smoke --lang zh
npx tm weekly --lang zh

# 有 OpenRouter Key（預設 minimax/minimax-m2.7）
npx tm digest --lang zh
npx tm drucker --lang zh

npx tm web
```

## Install AI tool skills

```bash
npx tm init --tool cursor       # Cursor (.cursor/rules + skills)
npx tm init --tool claude       # Claude Code (.claude/commands)
npx tm init --tool antigravity  # Antigravity (.antigravity/skills)
npx tm init --tool all          # all three
```

## Schedule

```bash
bash scripts/install-cron.sh                # Linux/macOS cron
bash scripts/install-launchd.macos.sh       # macOS launchd (preferred)
```

See [cron-schedule.md](cron-schedule.md) for what runs when.
