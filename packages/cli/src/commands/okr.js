import fs from 'node:fs';
import path from 'node:path';
import { dataPath, ensureDir, TEMPLATES_DIR } from '../lib/paths.js';
import { stripOkrReviewSection } from '../lib/okr-for-prompt.js';
import { quarterLabel, yearLabel, todayStr, daysInQuarter, daysInYear } from '../lib/time.js';
import { complete, hasOpenRouterKey } from '../lib/openrouter.js';
import { PROMPTS_DIR } from '../lib/paths.js';
import { notify } from '../lib/telegram.js';
import { resolveLang, t } from '../lib/i18n.js';

function periodFile(period) {
  return dataPath('okr', `${period}.md`);
}

function templateFor(period) {
  if (/Q[1-4]$/.test(period)) return path.join(TEMPLATES_DIR, 'okr_quarterly.md');
  if (/-Y$/.test(period)) return path.join(TEMPLATES_DIR, 'okr_annual.md');
  return null;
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

function readWeeklyReports(period) {
  const labels = weeksInPeriod(period);
  const out = [];
  for (const w of labels) {
    const f = dataPath('reports', `${w}.md`);
    if (fs.existsSync(f)) out.push({ week: w, content: fs.readFileSync(f, 'utf-8') });
  }
  return out;
}

async function doInit(period) {
  const lang = resolveLang();
  const file = periodFile(period);
  if (fs.existsSync(file)) {
    console.log(`! ${t('okr.exists', lang)} ${file}`);
    return;
  }
  const tpl = templateFor(period);
  if (!tpl || !fs.existsSync(tpl)) {
    console.error(`Template not found for period: ${period}`);
    process.exit(2);
  }
  ensureDir(path.dirname(file));
  let body = fs.readFileSync(tpl, 'utf-8').replace(/{{PERIOD}}/g, period).replace(/{{TODAY}}/g, todayStr());
  fs.writeFileSync(file, body, 'utf-8');
  console.log(`✓ ${t('okr.created', lang)} ${file}`);
}

async function doShow(period, opts) {
  const lang = resolveLang();
  const file = periodFile(period);
  if (!fs.existsSync(file)) {
    console.log(`${t('okr.review.no_file', lang)} ${file}`);
    return;
  }
  const text = fs.readFileSync(file, 'utf-8');
  console.log(text);
  if (opts.notify) {
    const res = await notify(`OKR ${period}\n\n${text.slice(0, 3500)}`);
    if (res.sent) console.log('✓ Telegram pushed');
    else console.log(`• Telegram fallback: ${res.fallbackPath}`);
  }
}

async function doReview(period, opts) {
  const lang = resolveLang();
  const file = periodFile(period);
  if (!fs.existsSync(file)) {
    console.log(`${t('okr.review.no_file', lang)} ${file}`);
    return;
  }
  if (!hasOpenRouterKey()) {
    console.log(`! ${t('okr.review.no_key', lang)}`);
    return;
  }

  const okrFull = fs.readFileSync(file, 'utf-8');
  const okrForPrompt = stripOkrReviewSection(okrFull);
  const reports = readWeeklyReports(period);
  const reportsText = reports.length
    ? reports.map((r) => `### ${r.week}\n${r.content}`).join('\n\n---\n\n')
    : (lang === 'zh' ? '_本期間尚無週報_' : '_No weekly reports yet for this period_');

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
  // Append review block to OKR file (replacing previous review if present)
  const sectionMarker = lang === 'zh' ? '## OKR 檢核' : '## OKR Review';
  const updated = okrFull.replace(new RegExp(`\\n*${sectionMarker.replace(/[*]/g, '\\$&')}[\\s\\S]*$`, 'i'), '').trimEnd();
  const newBody = `${updated}\n\n---\n\n${cleaned}\n`;
  fs.writeFileSync(file, newBody, 'utf-8');
  console.log(`✓ ${t('okr.review.done', lang)} ${file}  (model: ${model})`);

  if (opts.notify) {
    const summary = `OKR ${lang === 'zh' ? '檢核' : 'Review'} — ${period}\n\n${cleaned.slice(0, 3500)}`;
    const res = await notify(summary);
    if (res.sent) console.log('✓ Telegram pushed');
    else console.log(`• Telegram fallback: ${res.fallbackPath}`);
  }
}

export default async function okrCmd(args) {
  const scope = args.shift();
  const action = args.shift();
  if (!scope || !['quarter', 'year'].includes(scope)) {
    console.error('Usage: tm okr quarter|year init|show|review [PERIOD] [--notify]');
    process.exit(2);
  }
  if (!action || !['init', 'show', 'review'].includes(action)) {
    console.error('Usage: tm okr quarter|year init|show|review [PERIOD] [--notify]');
    process.exit(2);
  }
  const opts = { notify: args.includes('--notify') };
  const explicitPeriod = args.find((a) => /^\d{4}-(Q[1-4]|Y)$/.test(a));
  const period = explicitPeriod || (scope === 'quarter' ? quarterLabel() : yearLabel());

  if (action === 'init') return doInit(period);
  if (action === 'show') return doShow(period, opts);
  if (action === 'review') return doReview(period, opts);
}
