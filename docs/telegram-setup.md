# Telegram setup

Used by `tm notify`, `tm top5 notify`, `tm drucker --notify`, `tm okr ... --notify`. Without it, those commands fall back to writing into `data/notifications/YYYY-MM-DD.md`.

## 1. Create a bot

1. Open Telegram, talk to **@BotFather**.
2. `/newbot` → choose a name (e.g. `time-master`) and a username ending in `bot`.
3. BotFather replies with a **token** like `1234567890:AaBbCc...`. Save it.

## 2. Find your chat id

1. Send your new bot any message (e.g. "hi").
2. Visit:

```
https://api.telegram.org/bot<TOKEN>/getUpdates
```

3. Look for `"chat":{"id":<NUMBER>...}`. That's your chat id.

## 3. Configure

```bash
# .env
TELEGRAM_BOT_TOKEN=1234567890:AaBbCc...
TELEGRAM_CHAT_ID=99999999
```

## 4. Test

```bash
npx tm notify "hello from time-master"
```

If `Telegram NOT set` appears in `tm doctor`, double-check there are no quotes around the values.
