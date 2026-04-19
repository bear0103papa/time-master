import fs from 'node:fs';
import path from 'node:path';
import { dataPath, ensureDir, getDataDir } from '../lib/paths.js';
import { okrWeeklyExcerptMarkdown } from '../lib/okr-for-prompt.js';
import { isoWeekDays, isoWeekInfo, isoWeekDayStringsFromLabel } from '../lib/time.js';
import { readLogDays, aggregate } from '../lib/jsonl.js';
import { readFileActivityForDays, formatHmInTz } from '../lib/activity-read.js';
import { resolveLang, t } from '../lib/i18n.js';

function pct(n, total) {
  if (!total) return '0%';
  return `${Math.round((n / total) * 100)}%`;
}

function fmtPie(byType, total, lang) {
  const order = Object.entries(byType).sort((a, b) => b[1] - a[1]);
  const lines = [];
  for (const [k, v] of order) {
    const bar = '█'.repeat(Math.max(1, Math.round((v / total) * 20)));
    lines.push(`- ${k.padEnd(8)} ${String(v).padStart(3)}  ${pct(v, total).padStart(4)}  ${bar}`);
  }
  return lines.join('\n');
}

function groupByTagAndDate(entries) {
  const out = {};
  for (const e of entries) {
    const tags = Array.isArray(e.tag) ? e.tag : e.tag ? [e.tag] : ['(untagged)'];
    for (const tag of tags) {
      if (!out[tag]) out[tag] = [];
      out[tag].push(e);
    }
  }
  return out;
}

function pullWeekArg(argv) {
  const args = [...argv];
  const i = args.indexOf('--week');
  if (i >= 0 && args[i + 1]) {
    const w = args[i + 1];
    args.splice(i, 2);
    if (!/^\d{4}-W\d{2}$/.test(w)) {
      console.error('Invalid --week (expected YYYY-Www)');
      process.exit(2);
    }
    return { week: w, rest: args };
  }
  return { week: null, rest: args };
}

export default async function weeklyCmd(argv = []) {
  const lang = resolveLang();
  const { week: weekOpt, rest } = pullWeekArg(argv);
  if (rest.length) {
    console.error('Usage: tm weekly [--week YYYY-Www]');
    process.exit(2);
  }
  const label = weekOpt || isoWeekInfo().label;
  const days = weekOpt ? isoWeekDayStringsFromLabel(weekOpt) : isoWeekDays();
  if (weekOpt && !days) {
    console.error('Invalid --week');
    process.exit(2);
  }
  const entries = readLogDays(days);
  const agg = aggregate(entries);
  const fileActs = readFileActivityForDays(days);

  const out = dataPath('reports', `${label}.md`);
  ensureDir(path.dirname(out));

  const dateRange = `${days[0]} → ${days[6]}`;
  const isZh = lang === 'zh';
  const lines = [];
  lines.push(`# ${isZh ? '週報' : 'Weekly Report'} — ${label}`);
  lines.push('');
  lines.push(`**${isZh ? '期間' : 'Period'}:** ${dateRange}`);
  lines.push(`**${isZh ? '手動紀錄筆數' : 'Manual log entries'}:** ${agg.total}`);
  lines.push(`**${isZh ? '檔案變更筆數' : 'File change events'}:** ${fileActs.length}`);
  lines.push('');

  const hasManual = agg.total > 0;
  const hasFiles = fileActs.length > 0;

  if (!hasManual && !hasFiles) {
    lines.push(isZh ? '本週無手動紀錄與檔案變更。' : '_No manual log entries or file changes this week._');
    lines.push('');
    lines.push(`## ${isZh ? 'OKR 對照參考' : 'OKR alignment reference'}`);
    lines.push('');
    lines.push(
      isZh
        ? '_摘自本季／年度 OKR（已去除舊檢核區），供本週與後續 **OKR 檢核** 對照。_'
        : '_Quarterly/annual OKR excerpts (review sections stripped) for this week and **OKR review**._',
    );
    lines.push('');
    lines.push(okrWeeklyExcerptMarkdown(getDataDir(), days[0], lang));
    lines.push('');
    fs.writeFileSync(out, lines.join('\n') + '\n', 'utf-8');
    console.log(`! ${t('weekly.no_logs', lang)}: ${out}`);
    return;
  }

  if (hasManual) {
    lines.push(`## ${isZh ? '時間分布（依 type）' : 'Time Distribution (by type)'}`);
    lines.push('');
    lines.push('```');
    lines.push(fmtPie(agg.byType, agg.total, lang));
    lines.push('```');
    lines.push('');

    if (Object.keys(agg.byTag).length) {
      lines.push(`## ${isZh ? '主題分布（依 tag）' : 'Tag Distribution'}`);
      lines.push('');
      const tagSorted = Object.entries(agg.byTag).sort((a, b) => b[1] - a[1]);
      for (const [k, v] of tagSorted) {
        lines.push(`- \`${k}\` × ${v}`);
      }
      lines.push('');
    }

    lines.push(`## ${isZh ? '本週紀錄（依 tag 分組）' : 'This Week (grouped by tag)'}`);
    lines.push('');
    const grouped = groupByTagAndDate(entries);
    const tagsOrdered = Object.keys(grouped).sort((a, b) => grouped[b].length - grouped[a].length);
    for (const tag of tagsOrdered) {
      lines.push(`### #${tag}`);
      for (const e of grouped[tag]) {
        const time = String(e.ts).slice(11, 16);
        lines.push(`- **${e.date} ${time}** [${e.type}] ${e.note}`);
      }
      lines.push('');
    }
  }

  if (hasFiles) {
    lines.push(`## ${isZh ? '檔案變更（data/ 監看）' : 'File changes (data/ watcher)'}`);
    lines.push('');
    lines.push(
      isZh
        ? '_來自 `activity_log.*.jsonl` 的 `file_change`，與手動 `tm log` 分開。_'
        : '_`file_change` events from `activity_log.*.jsonl` (separate from manual `tm log`)._',
    );
    lines.push('');
    for (const e of fileActs) {
      const hm = formatHmInTz(e.ts);
      const sum = typeof e.summary === 'string' ? e.summary : JSON.stringify(e.payload || {});
      lines.push(`- **${e.date} ${hm}** ${sum}`);
    }
    lines.push('');
  }

  // Inbox highlights block (if files exist)
  const highlightTitleZh = '今日精華';
  const highlightTitleEn = "Today's Highlights";
  const inboxBits = [];
  for (const d of days) {
    const ip = dataPath('inbox', `${d}.md`);
    if (!fs.existsSync(ip)) continue;
    const raw = fs.readFileSync(ip, 'utf-8');
    const m = raw.match(new RegExp(`##\\s+(?:${highlightTitleEn}|${highlightTitleZh})[\\s\\S]*?(?=\\n##\\s|$)`));
    if (m) inboxBits.push(`#### ${d}\n${m[0].replace(/^##\s+/, '')}`);
  }
  if (inboxBits.length) {
    lines.push(`## ${isZh ? '本週 inbox 精華' : 'Inbox Highlights This Week'}`);
    lines.push('');
    lines.push(inboxBits.join('\n\n'));
    lines.push('');
  }

  lines.push(`## ${isZh ? 'OKR 對照參考' : 'OKR alignment reference'}`);
  lines.push('');
  lines.push(
    isZh
      ? '_摘自本季／年度 OKR（已去除舊檢核區），供本週紀錄與後續 **OKR 檢核** 對照。_'
      : '_Quarterly/annual OKR excerpts (review sections stripped) for weekly evidence and **OKR review**._',
  );
  lines.push('');
  lines.push(okrWeeklyExcerptMarkdown(getDataDir(), days[0], lang));
  lines.push('');

  fs.writeFileSync(out, lines.join('\n') + '\n', 'utf-8');
  console.log(`✓ ${t('weekly.done', lang)} ${out}`);
}
