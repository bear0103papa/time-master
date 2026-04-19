import fs from 'node:fs';
import path from 'node:path';
import { quarterLabel, yearLabel } from './time.js';

/** Remove appended AI review blocks so prompts stay goals-focused. */
export function stripOkrReviewSection(md) {
  let s = md;
  const res = [
    /\n---\s*\n+\s*##\s+OKR\s*檢核[\s\S]*$/i,
    /\n---\s*\n+\s*##\s+OKR\s+Review[\s\S]*$/i,
    /\n##\s+OKR\s*檢核[\s\S]*$/i,
    /\n##\s+OKR\s+Review[\s\S]*$/i,
  ];
  for (const re of res) s = s.replace(re, '');
  return s.trimEnd();
}

/** @param {string} ymd `YYYY-MM-DD` */
export function periodsForYmd(ymd) {
  const d = new Date(`${ymd}T12:00:00`);
  return [quarterLabel(d), yearLabel(d)];
}

/**
 * @param {string} dataDir
 * @param {string[]} periods e.g. ['2026-Q2','2026-Y']
 * @param {number} maxEach
 * @returns {{ period: string; body: string }[]}
 */
export function readOkrPromptParts(dataDir, periods, maxEach = 8000) {
  const seen = new Set();
  const parts = [];
  for (const period of periods) {
    if (!period || seen.has(period)) continue;
    seen.add(period);
    const f = path.join(dataDir, 'okr', `${period}.md`);
    if (!fs.existsSync(f)) continue;
    let body = stripOkrReviewSection(fs.readFileSync(f, 'utf-8'));
    if (body.length > maxEach) body = body.slice(0, maxEach) + '\n\n…';
    parts.push({ period, body });
  }
  return parts;
}

/** Block for LLM user prompts (Top5 / Drucker / Digest). */
export function okrLlmBlockForYmd(dataDir, ymd, lang) {
  const parts = readOkrPromptParts(dataDir, periodsForYmd(ymd));
  if (!parts.length) {
    return lang === 'zh'
      ? '（尚無對應的 `okr/{本季}.md` / `okr/{本年}.md`；請仍依紀律產出，並一句話註明缺目標檔。）'
      : '(_No `okr/YYYY-Qn.md` or `okr/YYYY-Y.md` for this date — proceed and note in one sentence if goals are missing._)';
  }
  const title =
    lang === 'zh'
      ? '## 當期 OKR 參照（目標檔摘录；產出須能支持後續 OKR 檢核）'
      : '## OKR context (goal excerpt; align output for later **OKR review**)';
  const blocks = parts.map((p) => `### ${p.period}\n\n${p.body}`);
  return `${title}\n\n${blocks.join('\n\n')}`;
}

/** Markdown body for weekly report appendix (no outer `##`). */
export function okrWeeklyExcerptMarkdown(dataDir, weekFirstYmd, lang) {
  const parts = readOkrPromptParts(dataDir, periodsForYmd(weekFirstYmd));
  if (!parts.length) {
    return lang === 'zh'
      ? '_（尚無本季／年度 OKR 檔；建立 `okr/YYYY-Qn.md` 或 `okr/YYYY-Y.md` 後會自動附錄於此。）_'
      : '_(No quarterly/annual OKR files yet — add `okr/YYYY-Qn.md` or `okr/YYYY-Y.md` to include excerpts here.)_';
  }
  return parts.map((p) => `### OKR — ${p.period}\n\n${p.body}`).join('\n\n');
}
