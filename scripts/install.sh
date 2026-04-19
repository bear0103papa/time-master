#!/usr/bin/env bash
# time-master — one-shot installer
# Usage:   bash scripts/install.sh [--tool cursor|claude|antigravity|all|none]
set -euo pipefail

cd "$(dirname "$0")/.."

TOOL="none"
for arg in "$@"; do
  case "$arg" in
    --tool=*) TOOL="${arg#*=}" ;;
    --tool)   shift; TOOL="${1:-none}" ;;
  esac
done

echo "→ npm install"
npm install

echo "→ npx tm init --tool ${TOOL}"
npx tm init --tool "${TOOL}"

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "→ created .env from .env.example"
fi

echo
echo "Done. Next steps:"
echo "  1. Edit .env (OPENROUTER_API_KEY / TELEGRAM_*)"
echo "  2. npx tm doctor"
echo "  3. npx tm log \"first entry\" --type code --tag smoke"
echo "  4. npx tm weekly"
echo "  5. (optional) bash scripts/install-cron.sh"
echo "  6. (optional) npx tm web"
