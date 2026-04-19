import { appendLog, readLogDay } from '../lib/jsonl.js';
import { todayStr, isoNow } from '../lib/time.js';
import { t, resolveLang } from '../lib/i18n.js';

const VALID_TYPES = ['meeting', 'read', 'code', 'think', 'admin', 'break', 'other'];

function parseArgs(args) {
  const out = { note: '', type: 'other', tag: [], showToday: false };
  let positional = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--type' && args[i + 1]) out.type = args[++i];
    else if (a.startsWith('--type=')) out.type = a.split('=')[1];
    else if (a === '--tag' && args[i + 1]) out.tag = args[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a.startsWith('--tag=')) out.tag = a.split('=')[1].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === 'show') out.subcmd = 'show';
    else if (a === '--today') out.showToday = true;
    else if (a.startsWith('--')) continue;
    else positional.push(a);
  }
  out.note = positional.join(' ').trim();
  return out;
}

export default async function logCmd(args) {
  const opts = parseArgs(args);
  const lang = resolveLang();

  if (opts.subcmd === 'show') {
    return showToday();
  }

  if (!opts.note) {
    console.error('Usage: tm log "<note>" [--type T] [--tag a,b]');
    process.exit(2);
  }
  if (!VALID_TYPES.includes(opts.type)) {
    console.warn(`! unknown type "${opts.type}", using "other"`);
    opts.type = 'other';
  }
  const date = todayStr();
  const entry = {
    ts: isoNow(),
    type: opts.type,
    tag: opts.tag.length ? opts.tag : undefined,
    note: opts.note,
  };
  const file = appendLog(date, entry);
  const tagStr = entry.tag ? ` #${entry.tag.join(' #')}` : '';
  console.log(`${t('log.logged', lang)}: ${entry.type}${tagStr}`);
  console.log(`${t('log.appended', lang)} ${file}`);
}

function showToday() {
  const date = todayStr();
  const entries = readLogDay(date);
  if (entries.length === 0) {
    console.log(`(no entries for ${date})`);
    return;
  }
  for (const e of entries) {
    const time = String(e.ts).slice(11, 16);
    const tag = Array.isArray(e.tag) ? e.tag.join(',') : e.tag || '';
    const tagStr = tag ? ` #${tag}` : '';
    console.log(`${time} [${e.type}]${tagStr} ${e.note}`);
  }
}
