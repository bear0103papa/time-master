import fs from 'node:fs';
import path from 'node:path';
import { getDataDir } from './paths.js';

function isActivityLogBasename(name) {
  if (name === 'activity_log.jsonl') return true;
  return /^activity_log\.[a-zA-Z0-9._-]+\.jsonl$/.test(name);
}

/** YYYY-MM-DD in TM_TZ for an ISO instant */
export function calendarDayInTz(isoStr) {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return null;
  const tzId = process.env.TM_TZ || 'UTC';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tzId,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

/** HH:mm in TM_TZ */
export function formatHmInTz(isoStr) {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '—';
  const tzId = process.env.TM_TZ || 'UTC';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: tzId,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

/**
 * file_change rows from activity_log*.jsonl whose calendar day (TM_TZ) is in dayStrings.
 * @param {string[]} dayStrings
 * @returns {Array<{ ts: string, summary: string, source: string, date: string, id?: string, payload?: object }>}
 */
export function readFileActivityForDays(dayStrings) {
  const daySet = new Set(dayStrings);
  const root = getDataDir();
  let names = [];
  try {
    names = fs.readdirSync(root).filter(isActivityLogBasename);
  } catch {
    return [];
  }
  const out = [];
  for (const name of names) {
    const fp = path.join(root, name);
    let raw = '';
    try {
      raw = fs.readFileSync(fp, 'utf-8');
    } catch {
      continue;
    }
    for (const line of raw.split(/\r?\n/).filter(Boolean)) {
      try {
        const e = JSON.parse(line);
        if (!e || e.source !== 'file_change' || typeof e.ts !== 'string') continue;
        const cal = calendarDayInTz(e.ts);
        if (!cal || !daySet.has(cal)) continue;
        out.push({ ...e, date: cal });
      } catch {
        /* skip */
      }
    }
  }
  out.sort((a, b) => String(a.ts).localeCompare(String(b.ts)));
  return out;
}
