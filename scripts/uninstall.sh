#!/usr/bin/env bash
# time-master — remove cron block + launchd jobs
set -euo pipefail

BLOCK_START="# >>> time-master >>>"
BLOCK_END="# <<< time-master <<<"

# Cron
EXISTING=$(crontab -l 2>/dev/null || true)
CLEANED=$(printf "%s" "${EXISTING}" | awk -v s="${BLOCK_START}" -v e="${BLOCK_END}" '
  $0 == s {skip=1; next}
  $0 == e {skip=0; next}
  !skip {print}
')
printf "%s\n" "${CLEANED}" | crontab - || true
echo "✓ removed cron block"

# launchd (macOS)
LA="${HOME}/Library/LaunchAgents"
for f in tm.daily.fetch.digest tm.daily.top5.notify tm.weekly.sunday; do
  if [[ -f "${LA}/${f}.plist" ]]; then
    launchctl unload "${LA}/${f}.plist" 2>/dev/null || true
    rm -f "${LA}/${f}.plist"
    echo "✓ removed ${f}"
  fi
done

echo "Done. Data in data/ is untouched."
