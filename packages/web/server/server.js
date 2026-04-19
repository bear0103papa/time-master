import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import dotenv from 'dotenv';
import {
  hasOpenRouterKey,
  runDigest,
  runDrucker,
  runOkrReview,
  runTop5Generate,
} from './ai-generate.js';
import { readRecentActivities, activityLogWritePath } from './activity-log.js';
import { startActivityWatcher } from './activity-watcher.js';
import { runTmCli } from './run-tm.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');

dotenv.config({ path: path.join(REPO_ROOT, '.env') });

function getDataDir() {
  const env = process.env.TM_DATA_DIR;
  if (env && env.trim()) {
    return path.isAbsolute(env) ? env : path.resolve(REPO_ROOT, env);
  }
  return path.join(REPO_ROOT, 'data');
}

function dp(...segs) {
  return path.join(getDataDir(), ...segs);
}

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, 'utf-8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => {
      try { return JSON.parse(l); } catch { return null; }
    })
    .filter(Boolean);
}

const app = express();
app.use(express.json({ limit: '512kb' }));

const WRITE = process.env.TM_WEB_WRITE === '1';

const ACTIVITY_WATCH =
  process.env.TM_ACTIVITY_WATCH !== '0' && process.env.TM_ACTIVITY_WATCH !== 'false';

app.get('/api/health', (req, res) => {
  const dataDir = getDataDir();
  res.json({
    ok: true,
    dataDir,
    write: WRITE,
    openrouter: hasOpenRouterKey(),
    activityWatch: ACTIVITY_WATCH,
    activityLogFile: path.basename(activityLogWritePath(dataDir)),
  });
});

function aiGuard(res) {
  if (!WRITE) {
    res.status(403).json({ error: 'read-only: enable TM_WEB_WRITE=1 or `tm web --write`' });
    return false;
  }
  if (!hasOpenRouterKey()) {
    res.status(503).json({ error: 'OPENROUTER_API_KEY not set' });
    return false;
  }
  return true;
}

function writeGuard(res) {
  if (!WRITE) {
    res.status(403).json({ error: 'read-only: enable TM_WEB_WRITE=1 or `tm web --write`' });
    return false;
  }
  return true;
}

async function execTm(res, argv) {
  const dataDir = getDataDir();
  const r = await runTmCli({ repoRoot: REPO_ROOT, dataDir, argv });
  if (!r.ok) return res.status(400).json({ ok: false, error: r.error });
  return res.json({ ok: true, output: r.output });
}

app.post('/api/actions/fetch', async (req, res) => {
  if (!writeGuard(res)) return;
  const date = req.body?.date;
  if (date != null && typeof date === 'string' && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'bad date' });
  }
  const argv = date ? ['fetch', '--date', date] : ['fetch'];
  return execTm(res, argv);
});

app.post('/api/actions/weekly', async (req, res) => {
  if (!writeGuard(res)) return;
  const week = req.body?.week;
  if (week != null && typeof week === 'string' && !/^\d{4}-W\d{2}$/.test(week)) {
    return res.status(400).json({ error: 'bad week' });
  }
  const argv = week ? ['weekly', '--week', week] : ['weekly'];
  return execTm(res, argv);
});

app.post('/api/actions/okr-init', async (req, res) => {
  if (!writeGuard(res)) return;
  const scope = req.body?.scope === 'year' ? 'year' : 'quarter';
  const period = req.body?.period;
  if (period != null && typeof period === 'string' && !/^\d{4}-(Q[1-4]|Y)$/.test(period)) {
    return res.status(400).json({ error: 'bad period' });
  }
  const argv = period ? ['okr', scope, 'init', period] : ['okr', scope, 'init'];
  return execTm(res, argv);
});

app.post('/api/ai/digest', async (req, res) => {
  if (!aiGuard(res)) return;
  const date = req.body?.date;
  try {
    const r = await runDigest({ dataDir: getDataDir(), date });
    if (!r.ok) return res.status(400).json(r);
    res.json(r);
  } catch (e) {
    res.status(500).json({ error: e?.message || String(e) });
  }
});

app.post('/api/ai/drucker', async (req, res) => {
  if (!aiGuard(res)) return;
  const week = req.body?.week;
  if (!week || typeof week !== 'string') {
    return res.status(400).json({ error: 'week required (YYYY-Www)' });
  }
  try {
    const r = await runDrucker({ dataDir: getDataDir(), week });
    if (!r.ok) return res.status(400).json(r);
    res.json(r);
  } catch (e) {
    res.status(500).json({ error: e?.message || String(e) });
  }
});

app.post('/api/ai/okr-review', async (req, res) => {
  if (!aiGuard(res)) return;
  const period = req.body?.period;
  if (!period || typeof period !== 'string') {
    return res.status(400).json({ error: 'period required (e.g. 2026-Q2 or 2026-Y)' });
  }
  try {
    const r = await runOkrReview({ dataDir: getDataDir(), period });
    if (!r.ok) return res.status(400).json(r);
    res.json(r);
  } catch (e) {
    res.status(500).json({ error: e?.message || String(e) });
  }
});

app.post('/api/ai/top5', async (req, res) => {
  if (!aiGuard(res)) return;
  const date = req.body?.date;
  try {
    const r = await runTop5Generate({ dataDir: getDataDir(), date });
    if (!r.ok) return res.status(400).json(r);
    res.json(r);
  } catch (e) {
    res.status(500).json({ error: e?.message || String(e) });
  }
});

app.get('/api/logs', (req, res) => {
  const logDir = dp('log');
  if (!fs.existsSync(logDir)) return res.json({ entries: [], dates: [] });
  const files = fs.readdirSync(logDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f)).sort();
  const from = req.query.from || files[0]?.slice(0, 10);
  const to = req.query.to || files[files.length - 1]?.slice(0, 10);
  const entries = [];
  for (const f of files) {
    const d = f.slice(0, 10);
    if (from && d < from) continue;
    if (to && d > to) continue;
    for (const e of readJsonl(path.join(logDir, f))) entries.push({ ...e, date: d });
  }
  entries.sort((a, b) => String(a.ts).localeCompare(String(b.ts)));
  res.json({
    entries,
    dates: files.map((f) => f.slice(0, 10)),
  });
});

app.get('/api/logs/:date', (req, res) => {
  const date = req.params.date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'bad date' });
  const file = dp('log', `${date}.jsonl`);
  res.json({ date, entries: readJsonl(file).map((e) => ({ ...e, date })) });
});

app.post('/api/logs', (req, res) => {
  if (!WRITE) return res.status(403).json({ error: 'read-only mode (start with TM_WEB_WRITE=1 or `tm web --write`)' });
  const { note, type, tag } = req.body || {};
  if (!note || typeof note !== 'string') return res.status(400).json({ error: 'note required' });
  const tz = process.env.TM_TZ || 'UTC';
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  const date = fmt.format(now);
  const entry = {
    ts: now.toISOString(),
    type: type || 'other',
    tag: Array.isArray(tag) ? tag : tag ? [tag] : undefined,
    note,
  };
  const file = dp('log', `${date}.jsonl`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, JSON.stringify(entry) + '\n', 'utf-8');
  res.json({ ok: true, file, entry });
});

app.get('/api/reports', (req, res) => {
  const dir = dp('reports');
  if (!fs.existsSync(dir)) return res.json({ weeks: [] });
  const files = fs.readdirSync(dir).filter((f) => /^\d{4}-W\d{2}\.md$/.test(f)).sort();
  res.json({ weeks: files.map((f) => f.replace(/\.md$/, '')) });
});

app.get('/api/reports/:week', (req, res) => {
  const week = req.params.week;
  if (!/^\d{4}-W\d{2}$/.test(week)) return res.status(400).json({ error: 'bad week' });
  const file = dp('reports', `${week}.md`);
  const drucker = dp('reports', `${week}_drucker.md`);
  res.json({
    week,
    report: fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : null,
    drucker: fs.existsSync(drucker) ? fs.readFileSync(drucker, 'utf-8') : null,
  });
});

app.get('/api/okr/:period', (req, res) => {
  const period = req.params.period;
  if (!/^\d{4}-(Q[1-4]|Y)$/.test(period)) return res.status(400).json({ error: 'bad period' });
  const file = dp('okr', `${period}.md`);
  res.json({
    period,
    content: fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : null,
  });
});

app.put('/api/okr/:period', (req, res) => {
  if (!writeGuard(res)) return;
  const period = req.params.period;
  if (!/^\d{4}-(Q[1-4]|Y)$/.test(period)) return res.status(400).json({ error: 'bad period' });
  const { content } = req.body || {};
  if (typeof content !== 'string') return res.status(400).json({ error: 'content required (string)' });
  const file = dp('okr', `${period}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf-8');
  res.json({ ok: true });
});

app.get('/api/okr', (req, res) => {
  const dir = dp('okr');
  if (!fs.existsSync(dir)) return res.json({ periods: [] });
  const files = fs.readdirSync(dir).filter((f) => /^\d{4}-(Q[1-4]|Y)\.md$/.test(f)).sort();
  res.json({ periods: files.map((f) => f.replace(/\.md$/, '')) });
});

app.get('/api/top5/:date', (req, res) => {
  const date = req.params.date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'bad date' });
  const file = dp('top5', `${date}.json`);
  if (!fs.existsSync(file)) return res.json({ date, items: [] });
  res.json(JSON.parse(fs.readFileSync(file, 'utf-8')));
});

app.put('/api/top5/:date', (req, res) => {
  if (!writeGuard(res)) return;
  const date = req.params.date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'bad date' });
  const { items, details } = req.body || {};
  if (!Array.isArray(items)) return res.status(400).json({ error: 'items array required' });
  const cleaned = items.map((x) => String(x).trim()).filter(Boolean).slice(0, 5);
  const detailsStr = typeof details === 'string' ? details : '';
  const file = dp('top5', `${date}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const payload = {
    date,
    source: 'manual',
    items: cleaned,
    details: detailsStr,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(file, JSON.stringify(payload, null, 2) + '\n', 'utf-8');
  res.json({ ok: true, date, items: cleaned, details: detailsStr });
});

app.get('/api/inbox/:date', (req, res) => {
  const date = req.params.date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'bad date' });
  const file = dp('inbox', `${date}.md`);
  res.json({
    date,
    content: fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : null,
  });
});

/** 檔案監看寫入的 activity_log（與手動 tm log 分開）；見 TM_ACTIVITY_WATCH */
app.get('/api/activity', (req, res) => {
  const days = req.query.days != null ? parseInt(String(req.query.days), 10) : 7;
  const limit = req.query.limit != null ? parseInt(String(req.query.limit), 10) : 400;
  const entries = readRecentActivities(getDataDir(), {
    days: Number.isFinite(days) ? days : 7,
    limit: Number.isFinite(limit) ? limit : 400,
  });
  res.json({ entries });
});

const PORT = parseInt(process.env.TM_API_PORT || '5174', 10);
app.listen(PORT, () => {
  const dataDir = getDataDir();
  console.log(`time-master read-API on http://localhost:${PORT}  (write=${WRITE ? 'on' : 'off'})`);
  console.log(`data dir: ${dataDir}`);
  if (ACTIVITY_WATCH) {
    startActivityWatcher(dataDir);
  } else {
    console.log('activity file watch: off (TM_ACTIVITY_WATCH=0 or false)');
  }
});
