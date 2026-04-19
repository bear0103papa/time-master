# Schedule

`scripts/install-cron.sh` writes the following block to your `crontab`:

| Cron expression       | What it runs                                                                          |
| --------------------- | ------------------------------------------------------------------------------------- |
| `0 6 * * *`           | `tm fetch` then `tm digest` — pull RSS sources, LLM-tag inbox                          |
| `0 8 * * *`           | `(tm top5 generate \|\| true) && tm top5 notify` — AI-generate Top 5 when possible, then Telegram |
| `0 22 * * *`          | `tm log show --today` piped into `tm notify` — daily summary to Telegram               |
| `0 18 * * 0`          | `tm weekly && tm drucker --notify && tm okr quarter review --notify` — Sunday review   |
| `0 9 1 1,4,7,10 *`    | `tm okr quarter show --notify` — push current quarter OKR on Jan/Apr/Jul/Oct 1         |
| `0 9 1 1 *`           | `tm okr year show --notify` — push annual OKR on Jan 1                                 |

Logs go to `data/notifications/cron.log`.

Inspect with:

```bash
crontab -l
tail -f data/notifications/cron.log
```

## macOS (preferred)

`scripts/install-launchd.macos.sh` installs three LaunchAgents:

- `tm.daily.fetch.digest` (06:00)
- `tm.daily.top5.notify` (08:00) — runs `top5 generate` then `top5 notify`
- `tm.weekly.sunday` (Sun 18:00)

```bash
launchctl list | grep tm.
tail -f data/notifications/launchd.log
```

## Uninstall

```bash
bash scripts/uninstall.sh
```
