import fs from 'node:fs';
import path from 'node:path';
import { dataPath, ensureDir } from './paths.js';

/** Append one entry as JSON line to data/log/YYYY-MM-DD.jsonl */
export function appendLog(date, entry) {
  const file = dataPath('log', `${date}.jsonl`);
  ensureDir(path.dirname(file));
  fs.appendFileSync(file, JSON.stringify(entry) + '\n', 'utf-8');
  return file;
}

/** Read one day's log entries. Returns [] if file missing/invalid. */
export function readLogDay(date) {
  const file = dataPath('log', `${date}.jsonl`);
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

/** Read multiple days, returns flat array sorted by ts. */
export function readLogDays(dates) {
  const all = [];
  for (const d of dates) {
    for (const entry of readLogDay(d)) all.push({ ...entry, date: d });
  }
  all.sort((a, b) => String(a.ts).localeCompare(String(b.ts)));
  return all;
}

/** Aggregate by `type` and `tag` from entries. */
export function aggregate(entries) {
  const byType = {};
  const byTag = {};
  for (const e of entries) {
    const t = e.type || 'other';
    byType[t] = (byType[t] || 0) + 1;
    const tags = Array.isArray(e.tag) ? e.tag : e.tag ? [e.tag] : [];
    for (const tg of tags) byTag[tg] = (byTag[tg] || 0) + 1;
  }
  return { byType, byTag, total: entries.length };
}
