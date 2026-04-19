import fs from 'node:fs';
import path from 'node:path';
import { dataPath, ensureDir, PROMPTS_DIR, getDataDir } from '../lib/paths.js';
import { isoWeekDays, isoWeekInfo, todayStr } from '../lib/time.js';
import { okrLlmBlockForYmd } from '../lib/okr-for-prompt.js';
import { complete, hasOpenRouterKey } from '../lib/openrouter.js';
import { notify } from '../lib/telegram.js';
import { resolveLang, t } from '../lib/i18n.js';

function parseTop5FromDrucker(md, lang) {
  const re = lang === 'zh'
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

export default async function druckerCmd(args) {
  const lang = resolveLang();
  const wantNotify = args.includes('--notify');

  const info = isoWeekInfo();
  const reportPath = dataPath('reports', `${info.label}.md`);
  if (!fs.existsSync(reportPath)) {
    console.log(`! ${t('drucker.no_weekly', lang)}: ${reportPath}`);
    return;
  }

  if (!hasOpenRouterKey()) {
    console.log(`! ${t('drucker.no_key', lang)}`);
    return;
  }

  const report = fs.readFileSync(reportPath, 'utf-8');
  const weekDays = isoWeekDays();
  const anchorYmd = weekDays[0] || todayStr();
  const okrBlock = okrLlmBlockForYmd(getDataDir(), anchorYmd, lang);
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
  const out = dataPath('reports', `${info.label}_drucker.md`);
  ensureDir(path.dirname(out));
  const header = `# ${lang === 'zh' ? '杜拉克週報' : 'Drucker Weekly Coaching'} — ${info.label}\n\n_${lang === 'zh' ? '產生時間' : 'Generated'}: ${new Date().toISOString()}_  · _model: ${model}_\n\n`;
  fs.writeFileSync(out, header + cleaned + '\n', 'utf-8');
  console.log(`✓ ${t('drucker.done', lang)} ${out}  (model: ${model})`);

  // Save Top 5 of the week
  const top5 = parseTop5FromDrucker(cleaned, lang);
  if (top5.length) {
    const date = todayStr();
    const top5File = dataPath('top5', `${date}.json`);
    ensureDir(path.dirname(top5File));
    fs.writeFileSync(
      top5File,
      JSON.stringify(
        {
          date,
          source: 'drucker',
          week: info.label,
          items: top5,
          updatedAt: new Date().toISOString(),
        },
        null,
        2,
      ) + '\n',
      'utf-8',
    );
    console.log(`✓ Top 5 ${lang === 'zh' ? '寫入' : 'saved'} ${top5File}`);
  }

  if (wantNotify) {
    const summary =
      (lang === 'zh' ? `杜拉克週報 ${info.label}\n\n` : `Drucker Weekly ${info.label}\n\n`) +
      cleaned.slice(0, 3500);
    const res = await notify(summary);
    if (res.sent) console.log('✓ Telegram pushed');
    else console.log(`• Telegram fallback: ${res.fallbackPath}`);
  }
}
