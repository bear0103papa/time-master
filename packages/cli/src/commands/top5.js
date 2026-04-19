import fs from 'node:fs';
import path from 'node:path';
import { dataPath, ensureDir, getDataDir } from '../lib/paths.js';
import { todayStr } from '../lib/time.js';
import { notify } from '../lib/telegram.js';
import { resolveLang, t } from '../lib/i18n.js';
import { generateDailyTop5 } from '../lib/top5-generate.js';

function file(date) {
  return dataPath('top5', `${date}.json`);
}

function load(date) {
  const f = file(date);
  if (!fs.existsSync(f)) return null;
  try {
    return JSON.parse(fs.readFileSync(f, 'utf-8'));
  } catch {
    return null;
  }
}

function save(date, items, details) {
  ensureDir(path.dirname(file(date)));
  const data = {
    date,
    items: items.slice(0, 5),
    details: details || '',
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(file(date), JSON.stringify(data, null, 2) + '\n', 'utf-8');
  return data;
}

function format(data, lang) {
  const title = lang === 'zh' ? `今日 Top 5 — ${data.date}` : `Top 5 Things — ${data.date}`;
  const lines = [title, ''];
  data.items.forEach((it, i) => lines.push(`${i + 1}. ${it}`));
  if (data.details) lines.push('', data.details);
  return lines.join('\n');
}

export default async function top5Cmd(args) {
  const lang = resolveLang();
  const sub = args.shift() || 'show';

  if (sub === 'set') {
    const items = args.filter((a) => !a.startsWith('--'));
    const date = todayStr();
    const data = save(date, items);
    console.log(`✓ ${t('top5.set', lang)} ${date}: ${file(date)}`);
    console.log(format(data, lang));
    return;
  }

  if (sub === 'show') {
    const date = args[0] || todayStr();
    const data = load(date);
    if (!data) {
      console.log(`${t('top5.show.empty', lang)} ${date}`);
      return;
    }
    console.log(format(data, lang));
    return;
  }

  if (sub === 'generate' || sub === 'gen') {
    const date = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) || todayStr();
    const r = await generateDailyTop5({ dataDir: getDataDir(), date, lang });
    if (!r.ok) {
      if (r.error === 'no_input') console.log(`! ${t('top5.generate.no_input', lang)}`);
      else if (r.error === 'no_key') console.log(`! ${t('top5.generate.no_key', lang)}`);
      else if (r.error === 'parse_failed') console.log(`! ${t('top5.generate.parse_failed', lang)}`);
      else console.log(`! ${r.error}`);
      process.exit(1);
    }
    console.log(`✓ ${t('top5.generate.done', lang)} ${r.path}  (model: ${r.model})`);
    console.log(format(load(date), lang));
    return;
  }

  if (sub === 'notify') {
    const date = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) || todayStr();
    const data = load(date);
    if (!data) {
      console.log(`${t('top5.show.empty', lang)} ${date}`);
      return;
    }
    const res = await notify(format(data, lang));
    if (res.sent) console.log(`✓ ${t('top5.notify.sent', lang)}`);
    else console.log(`• ${t('top5.notify.fallback', lang)} ${res.fallbackPath}`);
    return;
  }

  console.error('Usage: tm top5 set|show|generate|notify');
  process.exit(2);
}
