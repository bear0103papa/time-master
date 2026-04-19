#!/usr/bin/env bash
# time-master — install macOS launchd jobs
# Equivalent to install-cron.sh but uses launchd (preferred on macOS).
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
NPX="$(command -v npx || echo /usr/local/bin/npx)"
NODE_DIR="$(dirname "$(command -v node)")"
LA="${HOME}/Library/LaunchAgents"
mkdir -p "${LA}" "${REPO}/data/notifications"

write_plist() {
  local label="$1"; shift
  local hour="$1"; shift
  local minute="$1"; shift
  local cmd="$1"; shift
  local weekday="${1:-}"

  local plist="${LA}/${label}.plist"
  local weekday_block=""
  if [[ -n "${weekday}" ]]; then
    weekday_block="    <key>Weekday</key><integer>${weekday}</integer>"
  fi

  cat > "${plist}" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${label}</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>-lc</string>
    <string>cd "${REPO}" && ${cmd}</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>${NODE_DIR}:/usr/local/bin:/usr/bin:/bin</string>
  </dict>
  <key>StandardOutPath</key><string>${REPO}/data/notifications/launchd.log</string>
  <key>StandardErrorPath</key><string>${REPO}/data/notifications/launchd.log</string>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key><integer>${hour}</integer>
    <key>Minute</key><integer>${minute}</integer>
${weekday_block}
  </dict>
</dict>
</plist>
PLIST

  launchctl unload "${plist}" 2>/dev/null || true
  launchctl load "${plist}"
  echo "Loaded ${label}"
}

write_plist "tm.daily.fetch.digest" 6 0 "${NPX} tm fetch && ${NPX} tm digest"
write_plist "tm.daily.top5.notify"  8 0 "(${NPX} tm top5 generate || true) && ${NPX} tm top5 notify"
write_plist "tm.weekly.sunday"     18 0 "${NPX} tm weekly && ${NPX} tm drucker --notify && ${NPX} tm okr quarter review --notify" 0

echo
echo "Loaded jobs:"
launchctl list | grep '^.*tm\.' || true
echo
echo "Logs: ${REPO}/data/notifications/launchd.log"
echo "Uninstall: bash scripts/uninstall.sh"
