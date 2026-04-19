import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { complete, hasOpenRouterKey } from '@time-master/cli/src/lib/openrouter.js';
import {
  todayStr,
  daysInQuarter,
  daysInYear,
  isoWeekDayStringsFromLabel,
} from '@time-master/cli/src/lib/time.js';
import { okrLlmBlockForYmd, stripOkrReviewSection } from '@time-master/cli/src/lib/okr-for-prompt.js';
import { generateDailyTop5 } from '@time-master/cli/src/lib/top5-generate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const PROMPTS_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'prompts');

export { hasOpenRouterKey };

function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

function resolveLang() {
  return process.env.TM_LANG === 'zh' ? 'zh' : 'en';
}

function parseTop5FromDrucker(md, lang) {
  const re =
    lang === 'zh'
      ? /##\s+本週\s*Top\s*5\s*Things[\s\S]*?(?=\n##\s|$)/i
      : /##\s+Top\s+5\s+Things\s+This\s+Week[\s\S]*?(?=\n##\s|$)/i;
  const m = md.match(re);
  if (!m) return [];
  const block = m[0];
  const items = [];
  for (const line of block.split('\n')) {
    const li = line.match(/^\s*(?:[-*]|\d+\.)\s+(.+)$/);
    if (li) items.push(li[1].trim());
    if (items.length >= 5) break;
  }
  return items;
}

function isoWeekLabel(date) {
  const target = new Date(date.valueOf());
  target.setUTCDate(target.getUTCDate() + 4 - (target.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((target - yearStart) / 86400000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

function weeksInPeriod(period) {
  if (/Q[1-4]$/.test(period)) {
    const [yearStr, qStr] = period.split('-Q');
    const days = daysInQuarter(parseInt(yearStr, 10), parseInt(qStr, 10));
    const labels = new Set(days.map((d) => isoWeekLabel(new Date(d + 'T00:00:00Z'))));
    return [...labels];
  }
  if (/-Y$/.test(period)) {
    const year = parseInt(period.split('-')[0], 10);
    const days = daysInYear(year);
    const labels = new Set(days.map((d) => isoWeekLabel(new Date(d + 'T00:00:00Z'))));
    return [...labels];
  }
  return [];
}

function readWeeklyReports(dataDir, period) {
  const labels = weeksInPeriod(period);
  const out = [];
  for (const w of labels) {
    const f = path.join(dataDir, 'reports', `${w}.md`);
    if (fs.existsSync(f)) out.push({ week: w, content: fs.readFileSync(f, 'utf-8') });
  }
  return out;
}

/**
 * @param {{ dataDir: string; date?: string }} opts
 */
export async function runDigest(opts) {
  const lang = resolveLang();
  const date = opts.date && /^\d{4}-\d{2}-\d{2}$/.test(opts.date) ? opts.date : todayStr();
  const inboxPath = path.join(opts.dataDir, 'inbox', `${date}.md`);
  if (!fs.existsSync(inboxPath)) {
    return { ok: false, error: 'no_inbox', path: inboxPath };
  }
  const inbox = fs.readFileSync(inboxPath, 'utf-8');
  const okrBlock = okrLlmBlockForYmd(opts.dataDir, date, lang);
  const promptFile = path.join(PROMPTS_DIR, `digest.${lang}.md`);
  const prompt = fs.readFileSync(promptFile, 'utf-8').replace('{{OKR}}', okrBlock).replace('{{INBOX}}', inbox);

  const { text, model } = await complete({
    system:
      lang === 'zh'
        ? '你是高效率的研究助理；精華取捨須對齊所附 OKR，以利後續檢核。'
        : 'You are a sharp research assistant; highlights must align with the OKRs provided for review.',
    user: prompt,
    maxTokens: 2048,
    temperature: 0.4,
  });

  const sectionTitle = lang === 'zh' ? '## 今日精華' : "## Today's Highlights";
  const cleaned = text.replace(/^```[\w-]*\n|\n```$/g, '').trim();
  const headerMatch = inbox.match(/^#\s+.+\n+/);
  const head = headerMatch ? headerMatch[0] : `# Inbox — ${date}\n\n`;
  let body = inbox.slice(head.length);
  body = body.replace(/^##\s+(?:Today's Highlights|今日精華)[\s\S]*?(?=\n##\s|$)/, '').trimStart();
  const highlightsBlock = cleaned.startsWith('##') ? cleaned : `${sectionTitle}\n\n${cleaned}`;
  const out = `${head}${highlightsBlock}\n\n${body}`.trimEnd() + '\n';
  fs.writeFileSync(inboxPath, out, 'utf-8');
  return { ok: true, model, path: inboxPath };
}

/**
 * @param {{ dataDir: string; week: string }} opts
 */
export async function runDrucker(opts) {
  const lang = resolveLang();
  const week = opts.week;
  if (!/^\d{4}-W\d{2}$/.test(week)) {
    return { ok: false, error: 'bad_week' };
  }
  const reportPath = path.join(opts.dataDir, 'reports', `${week}.md`);
  if (!fs.existsSync(reportPath)) {
    return { ok: false, error: 'no_report', path: reportPath };
  }
  const report = fs.readFileSync(reportPath, 'utf-8');
  const weekDays = isoWeekDayStringsFromLabel(week);
  const anchorYmd = weekDays?.[0] || todayStr();
  const okrBlock = okrLlmBlockForYmd(opts.dataDir, anchorYmd, lang);
  const promptFile = path.join(PROMPTS_DIR, `drucker.${lang}.md`);
  const prompt = fs.readFileSync(promptFile, 'utf-8').replace('{{OKR}}', okrBlock).replace('{{REPORT}}', report);

  const { text, model } = await complete({
    system:
      lang === 'zh'
        ? '你扮演彼得・杜拉克。冷靜、誠實、不安慰、不恭維；評論須對照所附 OKR 與週報事實。'
        : 'You ARE Peter Drucker. Calm, honest, no flattery, no hedging; ground critique in the OKRs provided and the weekly facts.',
    user: prompt,
    maxTokens: 3072,
    temperature: 0.5,
  });

  const cleaned = text.replace(/^```[\w-]*\n|\n```$/g, '').trim();
  const outPath = path.join(opts.dataDir, 'reports', `${week}_drucker.md`);
  ensureDir(path.dirname(outPath));
  const header = `# ${lang === 'zh' ? '杜拉克週報' : 'Drucker Weekly Coaching'} — ${week}\n\n_${lang === 'zh' ? '產生時間' : 'Generated'}: ${new Date().toISOString()}_  · _model: ${model}_\n\n`;
  fs.writeFileSync(outPath, header + cleaned + '\n', 'utf-8');

  const top5 = parseTop5FromDrucker(cleaned, lang);
  if (top5.length) {
    const date = todayStr();
    const top5File = path.join(opts.dataDir, 'top5', `${date}.json`);
    ensureDir(path.dirname(top5File));
    fs.writeFileSync(
      top5File,
      JSON.stringify(
        {
          date,
          source: 'drucker',
          week,
          items: top5,
          updatedAt: new Date().toISOString(),
        },
        null,
        2,
      ) + '\n',
      'utf-8',
    );
  }

  return { ok: true, model, path: outPath, week, top5Saved: top5.length > 0 };
}

/**
 * @param {{ dataDir: string; period: string }} opts
 */
export async function runOkrReview(opts) {
  const lang = resolveLang();
  const period = opts.period;
  if (!/^\d{4}-(Q[1-4]|Y)$/.test(period)) {
    return { ok: false, error: 'bad_period' };
  }
  const file = path.join(opts.dataDir, 'okr', `${period}.md`);
  if (!fs.existsSync(file)) {
    return { ok: false, error: 'no_okr', path: file };
  }
  const okrFull = fs.readFileSync(file, 'utf-8');
  const okrForPrompt = stripOkrReviewSection(okrFull);
  const reports = readWeeklyReports(opts.dataDir, period);
  const reportsText = reports.length
    ? reports.map((r) => `### ${r.week}\n${r.content}`).join('\n\n---\n\n')
    : lang === 'zh'
      ? '_本期間尚無週報_'
      : '_No weekly reports yet for this period_';

  const promptFile = path.join(PROMPTS_DIR, `okr-review.${lang}.md`);
  const prompt = fs
    .readFileSync(promptFile, 'utf-8')
    .replace(/{{PERIOD}}/g, period)
    .replace(/{{TODAY}}/g, todayStr())
    .replace('{{OKR}}', okrForPrompt)
    .replace('{{REPORTS}}', reportsText);

  const { text, model } = await complete({
    system: lang === 'zh' ? '你是嚴謹的 OKR 教練，只依證據評分。' : 'You are a strict OKR coach, evidence only.',
    user: prompt,
    maxTokens: 3072,
    temperature: 0.4,
  });

  const cleaned = text.replace(/^```[\w-]*\n|\n```$/g, '').trim();
  const sectionMarker = lang === 'zh' ? '## OKR 檢核' : '## OKR Review';
  const updated = okrFull.replace(new RegExp(`\\n*${sectionMarker.replace(/[*]/g, '\\$&')}[\\s\\S]*$`, 'i'), '').trimEnd();
  const newBody = `${updated}\n\n---\n\n${cleaned}\n`;
  fs.writeFileSync(file, newBody, 'utf-8');
  return { ok: true, model, path: file, period };
}

/**
 * @param {{ dataDir: string; date?: string }} opts
 */
export async function runTop5Generate(opts) {
  return generateDailyTop5({ dataDir: opts.dataDir, date: opts.date });
}
