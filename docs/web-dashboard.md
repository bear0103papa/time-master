# Web dashboard

```bash
npx tm web                   # open http://localhost:5173
npx tm web --write           # also enable POST /api/logs (Today form can submit)
npx tm web --port 8080
```

Under the hood, `tm web` boots two processes:

1. **Express read-API** on `http://localhost:5174` exposing your `data/` directory as JSON.
2. **Vite dev server** on `http://localhost:5173` (default) for the React UI.

## Pages

- **Today** — quick add form (only when `--write`), today's timeline, today's Top 5 card.
- **History** — 13-week heatmap (darker = more entries). Click any day to see its full entries with type/tag filters. **This is the page you use to answer "what did I do on April 3?"**.
- **Week** — pick any ISO week, see the time-split pie + tag bar + the markdown of `weekly` and `drucker` reports.
- **OKR** — pick any quarter or year, see the markdown.
- **Inbox** — pick any day, see the inbox markdown (with "Today's Highlights" if `tm digest` ran).

## Language toggle

Top-right `EN` / `中文` button. Persisted in `localStorage`.

## API

All endpoints are read-only by default:

- `GET /api/logs?from=YYYY-MM-DD&to=YYYY-MM-DD`
- `GET /api/logs/:date`
- `GET /api/reports`  → `{ weeks: [...] }`
- `GET /api/reports/:week`  → `{ report, drucker }`
- `GET /api/okr`  → `{ periods: [...] }`
- `GET /api/okr/:period`
- `GET /api/top5/:date`
- `GET /api/inbox/:date`

Write endpoints (only with `TM_WEB_WRITE=1` or `tm web --write`):

- `POST /api/logs`  body `{ note, type?, tag? }`
