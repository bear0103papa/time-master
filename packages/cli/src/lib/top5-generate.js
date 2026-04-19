import fs from 'node:fs';
import path from 'node:path';
import { complete, hasOpenRouterKey } from './openrouter.js';
import { todayStr } from './time.js';
import { okrLlmBlockForYmd } from './okr-for-prompt.js';
import { PROMPTS_DIR, ensureDir } from './paths.js';
import { resolveLang } from './i18n.js';

function readLogObjectsForDate(dataDir, date) {
  const file = path.join(dataDir, 'log', `${date}.jsonl`);
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, 'utf-8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

/** Parse model output: numbered lines and/or markdown bullets, max 5. */
export function parseTop5Numbered(md) {
  const cleaned = md.replace(/^```[\w-]*\n|\n```$/g, '').trim();
  const items = [];
  for (const raw of cleaned.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const m1 = line.match(/^\d+[\.\)、]\s*(.+)$/);
    if (m1) {
      items.push(m1[1].trim());
      continue;
    }
    const m2 = line.match(/^[-*]\s+(.+)$/);
    if (m2) items.push(m2[1].trim());
    if (items.length >= 5) break;
  }
  return items;
}

/**
 * @param {{ dataDir: string; date?: string; lang?: 'zh' | 'en' }} opts
 * @returns {Promise<{ ok: true; model: string; path: string } | { ok: false; error: string }>}
 */
export async function generateDailyTop5(opts) {
  const lang = opts.lang ?? resolveLang();
  const date =
    opts.date && /^\d{4}-\d{2}-\d{2}$/.test(opts.date) ? opts.date : todayStr();
  const entries = readLogObjectsForDate(opts.dataDir, date);
  const inboxPath = path.join(opts.dataDir, 'inbox', `${date}.md`);
  const inboxRaw = fs.existsSync(inboxPath) ? fs.readFileSync(inboxPath, 'utf-8') : '';
  const hasLogs = entries.length > 0;
  const hasInbox = inboxRaw.trim().length > 0;
  if (!hasLogs && !hasInbox) {
    return { ok: false, error: 'no_input' };
  }
  if (!hasOpenRouterKey()) {
    return { ok: false, error: 'no_key' };
  }

  const logBlock = hasLogs
    ? entries.map((e) => JSON.stringify({ ts: e.ts, type: e.type, tag: e.tag, note: e.note })).join('\n')
    : lang === 'zh'
      ? '（今日尚無時間紀錄）'
      : '(no time log entries for this day)';

  const inboxBlock = hasInbox ? inboxRaw.slice(0, 6000) : lang === 'zh' ? '（無 Inbox 內容）' : '(no inbox content)';
  const okrBlock = okrLlmBlockForYmd(opts.dataDir, date, lang);

  const promptFile = path.join(PROMPTS_DIR, `top5.${lang}.md`);
  const prompt = fs
    .readFileSync(promptFile, 'utf-8')
    .replace(/\{\{DATE\}\}/g, date)
    .replace('{{LOGS}}', logBlock)
    .replace('{{INBOX}}', inboxBlock)
    .replace('{{OKR}}', okrBlock);

  const { text, model } = await complete({
    system:
      lang === 'zh'
        ? '你是嚴謹的生產力教練，只輸出要求的清單格式；五條須對齊所附 OKR（若缺檔依 prompt 說明處理）。'
        : 'You are a rigorous productivity coach; output only the requested list format; five lines must align with the OKRs provided (if missing, follow the prompt).',
    user: prompt,
    maxTokens: 1024,
    temperature: 0.45,
  });

  const items = parseTop5Numbered(text);
  if (!items.length) {
    return { ok: false, error: 'parse_failed' };
  }

  const top5File = path.join(opts.dataDir, 'top5', `${date}.json`);
  ensureDir(path.dirname(top5File));
  const payload = {
    date,
    source: 'ai',
    items: items.slice(0, 5),
    details: '',
    updatedAt: new Date().toISOString(),
    model,
  };
  fs.writeFileSync(top5File, JSON.stringify(payload, null, 2) + '\n', 'utf-8');
  return { ok: true, model, path: top5File };
}
