#!/usr/bin/env bash
# time-master — install crontab entries (Linux/macOS)
# Idempotent: re-running replaces existing time-master block.
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
NPX="$(command -v npx || echo /usr/local/bin/npx)"

BLOCK_START="# >>> time-master >>>"
BLOCK_END="# <<< time-master <<<"

NEW_BLOCK=$(cat <<EOF
${BLOCK_START}
# Daily 06:00 — pull RSS sources + LLM-tag inbox
0 6 * * *      cd "${REPO}" && ${NPX} tm fetch && ${NPX} tm digest >> "${REPO}/data/notifications/cron.log" 2>&1

# Daily 08:00 — AI Top 5 then push reminder (generate skipped if no log/inbox or no API key)
0 8 * * *      cd "${REPO}" && (${NPX} tm top5 generate || true) && ${NPX} tm top5 notify >> "${REPO}/data/notifications/cron.log" 2>&1

# Daily 22:00 — show today's log via Telegram (so you remember)
0 22 * * *     cd "${REPO}" && ${NPX} tm log show --today | ${NPX} tm notify "$(cat)" >> "${REPO}/data/notifications/cron.log" 2>&1

# Sunday 18:00 — weekly + Drucker + OKR review (with Telegram push)
0 18 * * 0     cd "${REPO}" && ${NPX} tm weekly && ${NPX} tm drucker --notify && ${NPX} tm okr quarter review --notify >> "${REPO}/data/notifications/cron.log" 2>&1

# Quarter starts (1 Jan / 1 Apr / 1 Jul / 1 Oct) at 09:00 — push current OKR
0 9 1 1,4,7,10 * cd "${REPO}" && ${NPX} tm okr quarter show --notify >> "${REPO}/data/notifications/cron.log" 2>&1

# 1 Jan 09:00 — push annual OKR
0 9 1 1 *      cd "${REPO}" && ${NPX} tm okr year show --notify >> "${REPO}/data/notifications/cron.log" 2>&1
${BLOCK_END}
EOF
)

mkdir -p "${REPO}/data/notifications"

EXISTING=$(crontab -l 2>/dev/null || true)
CLEANED=$(printf "%s" "${EXISTING}" | awk -v s="${BLOCK_START}" -v e="${BLOCK_END}" '
  $0 == s {skip=1; next}
  $0 == e {skip=0; next}
  !skip {print}
')

printf "%s\n%s\n" "${CLEANED}" "${NEW_BLOCK}" | crontab -

echo "Installed time-master cron block. Verify with: crontab -l"
echo "Cron logs: ${REPO}/data/notifications/cron.log"
