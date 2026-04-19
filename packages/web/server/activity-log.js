import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';

/** @typedef {'file_change'} ActivitySource */

/**
 * 與研究員 Agent 相容的活動紀錄（NDJSON）
 * - 寫入：data/activity_log.<機器識別>.jsonl
 * - 讀取：合併 legacy activity_log.jsonl + 各機檔
 */

function machineLogSuffix() {
  const fromEnv = process.env.ACTIVITY_LOG_MACHINE_ID?.trim();
  const raw = fromEnv && fromEnv.length > 0 ? fromEnv : os.hostname();
  const s = raw.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
  return s || 'unknown';
}

const LOG_WRITE_BASENAME = `activity_log.${machineLogSuffix()}.jsonl`;

/** @param {string} dataDir */
export function activityLogWritePath(dataDir) {
  return path.join(dataDir, LOG_WRITE_BASENAME);
}

/** @param {string} name */
function isActivityLogDataBasename(name) {
  if (name === 'activity_log.jsonl') return true;
  return /^activity_log\.[a-zA-Z0-9._-]+\.jsonl$/.test(name);
}

/** @param {string} dataDir */
export function listActivityLogReadPaths(dataDir) {
  const out = [];
  try {
    for (const name of fs.readdirSync(dataDir)) {
      if (!isActivityLogDataBasename(name)) continue;
      out.push(path.join(dataDir, name));
    }
  } catch {
    return [];
  }
  return out.sort();
}

/** @param {string} p posix path */
export function isOurActivityLogPath(p) {
  const base = path.posix.basename(p.replace(/\\/g, '/'));
  return base === 'activity_log.jsonl' || /^activity_log\.[a-zA-Z0-9._-]+\.jsonl$/.test(base);
}

/**
 * @param {string} dataDir
 * @param {{ source: ActivitySource, summary: string, payload?: Record<string, unknown> }} entry
 */
export function recordActivity(dataDir, entry) {
  if (entry.source === 'file_change') {
    const p = entry.payload?.path;
    if (typeof p === 'string' && isOurActivityLogPath(p)) return;
  }
  const ts = new Date().toISOString();
  const id = crypto.randomUUID();
  const full = { id, ts, ...entry };
  const file = activityLogWritePath(dataDir);
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.appendFileSync(file, JSON.stringify(full) + '\n', 'utf-8');
  } catch (err) {
    console.error('[activity-log] write failed:', err);
  }
}

/**
 * @param {string} dataDir
 * @param {{ days?: number, limit?: number }} opts
 */
export function readRecentActivities(dataDir, opts = {}) {
  const days = Math.min(90, Math.max(1, opts.days ?? 7));
  const limit = Math.min(2000, Math.max(1, opts.limit ?? 400));
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const lines = [];
  for (const fp of listActivityLogReadPaths(dataDir)) {
    try {
      if (!fs.existsSync(fp)) continue;
      const content = fs.readFileSync(fp, 'utf-8');
      lines.push(...content.split(/\r?\n/).filter(Boolean));
    } catch {
      /* skip */
    }
  }
  /** @type {Array<{ id?: string, ts: string, source: string, summary: string, payload?: Record<string, unknown> }>} */
  const entries = [];
  for (const line of lines) {
    try {
      const e = JSON.parse(line);
      if (e && typeof e.ts === 'string') entries.push(e);
    } catch {
      /* skip */
    }
  }
  entries.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
  const filtered = entries.filter((e) => {
    const t = Date.parse(e.ts);
    return !Number.isNaN(t) && t >= cutoff;
  });
  return filtered.slice(0, limit);
}

export { isActivityLogDataBasename, LOG_WRITE_BASENAME };
