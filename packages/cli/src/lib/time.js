/** Timezone-aware date helpers. Default TZ is read from TM_TZ. */

function tz() {
  return process.env.TM_TZ || 'UTC';
}

/** YYYY-MM-DD in configured TZ. Optional Date defaults to now. */
export function todayStr(date = new Date()) {
  const tzId = tz();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: tzId,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(date);
}

/** ISO 8601 timestamp with TZ offset, e.g. 2026-04-19T15:30:00+08:00 */
export function isoNow(date = new Date()) {
  const tzId = tz();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tzId,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value || '00';
  const y = get('year');
  const m = get('month');
  const d = get('day');
  let H = get('hour');
  if (H === '24') H = '00';
  const M = get('minute');
  const S = get('second');
  const offset = tzOffset(date, tzId);
  return `${y}-${m}-${d}T${H}:${M}:${S}${offset}`;
}

/** "+08:00" / "-05:00" */
function tzOffset(date, tzId) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tzId,
    timeZoneName: 'longOffset',
  });
  const parts = dtf.formatToParts(date);
  const tzName = parts.find((p) => p.type === 'timeZoneName')?.value || 'GMT+00:00';
  const m = tzName.match(/GMT([+-]\d{1,2})(?::(\d{2}))?/);
  if (!m) return '+00:00';
  const hh = m[1].padStart(3, m[1].startsWith('-') ? '-0' : '+0');
  const mm = m[2] || '00';
  return `${hh}:${mm}`;
}

/** ISO week info: { year, week, label "YYYY-Www", weekStart Date, weekEnd Date } */
export function isoWeekInfo(date = new Date()) {
  // Convert "now" into the local TZ midnight, then compute ISO week (Mon-based).
  const ymd = todayStr(date).split('-').map((s) => parseInt(s, 10));
  const local = new Date(Date.UTC(ymd[0], ymd[1] - 1, ymd[2]));
  const dow = local.getUTCDay() || 7;
  const monday = new Date(local);
  monday.setUTCDate(local.getUTCDate() - dow + 1);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  // ISO week number
  const target = new Date(local.valueOf());
  target.setUTCDate(target.getUTCDate() + 4 - (target.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((target - yearStart) / 86400000 + 1) / 7);
  const wweek = String(week).padStart(2, '0');
  return {
    year: target.getUTCFullYear(),
    week,
    label: `${target.getUTCFullYear()}-W${wweek}`,
    weekStart: monday,
    weekEnd: sunday,
  };
}

/** Returns array of "YYYY-MM-DD" for each day from weekStart..weekEnd */
export function isoWeekDays(date = new Date()) {
  const info = isoWeekInfo(date);
  const out = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(info.weekStart);
    d.setUTCDate(info.weekStart.getUTCDate() + i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

/**
 * Seven calendar dates (YYYY-MM-DD) for ISO week label `YYYY-Www`, using the
 * same Monday anchor as ISO 8601 (UTC calendar math). Returns null if invalid.
 * @param {string} label
 * @returns {string[] | null}
 */
export function isoWeekDayStringsFromLabel(label) {
  const m = label.match(/^(\d{4})-W(\d{2})$/);
  if (!m) return null;
  const y = parseInt(m[1], 10);
  const w = parseInt(m[2], 10);
  if (!Number.isFinite(y) || w < 1 || w > 53) return null;
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const dow = jan4.getUTCDay() || 7;
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - dow + 1 + (w - 1) * 7);
  const out = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() + i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

/** Returns "YYYY-Q{1-4}" for the given date in TZ. */
export function quarterLabel(date = new Date()) {
  const ymd = todayStr(date).split('-').map((s) => parseInt(s, 10));
  const q = Math.ceil(ymd[1] / 3);
  return `${ymd[0]}-Q${q}`;
}

/** Returns "YYYY-Y" for annual OKR. */
export function yearLabel(date = new Date()) {
  return todayStr(date).slice(0, 4) + '-Y';
}

/** All days within the given quarter in TZ-local terms (YYYY-MM-DD). */
export function daysInQuarter(year, q) {
  const startMonth = (q - 1) * 3;
  const start = new Date(Date.UTC(year, startMonth, 1));
  const end = new Date(Date.UTC(year, startMonth + 3, 0));
  const out = [];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function daysInYear(year) {
  const out = [];
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year, 11, 31));
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}
