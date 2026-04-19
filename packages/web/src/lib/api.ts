export interface LogEntry {
  ts: string;
  date: string;
  type: string;
  tag?: string | string[];
  note: string;
}

/** 檔案監看寫入 data/activity_log.<machine>.jsonl（與手動 tm log 分開） */
export interface ActivityEntry {
  id?: string;
  ts: string;
  source: string;
  summary: string;
  payload?: { path?: string; event?: string };
}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

export type AiGenResult =
  | { ok: true; model: string; path: string; week?: string; top5Saved?: boolean; period?: string }
  | { ok: false; error: string; path?: string };

export type TmActionResult =
  | { ok: true; output?: string }
  | { ok: false; error: string };

export const api = {
  health: () =>
    get<{
      ok: boolean;
      dataDir: string;
      write: boolean;
      openrouter: boolean;
      activityWatch?: boolean;
      activityLogFile?: string;
    }>('/api/health'),
  logs: (from?: string, to?: string) => {
    const q = new URLSearchParams();
    if (from) q.set('from', from);
    if (to) q.set('to', to);
    const qs = q.toString();
    return get<{ entries: LogEntry[]; dates: string[] }>(`/api/logs${qs ? '?' + qs : ''}`);
  },
  logsForDate: (date: string) => get<{ date: string; entries: LogEntry[] }>(`/api/logs/${date}`),
  postLog: async (entry: { note: string; type?: string; tag?: string[] }) => {
    const res = await fetch('/api/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    return res.json() as Promise<{ ok?: boolean; error?: string }>;
  },
  reports: () => get<{ weeks: string[] }>('/api/reports'),
  report: (week: string) => get<{ week: string; report: string | null; drucker: string | null }>(`/api/reports/${week}`),
  okrList: () => get<{ periods: string[] }>('/api/okr'),
  okr: (period: string) => get<{ period: string; content: string | null }>(`/api/okr/${period}`),
  putOkr: async (period: string, content: string) => {
    const res = await fetch(`/api/okr/${encodeURIComponent(period)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    });
    const j = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) return { ok: false as const, error: j.error || `${res.status}` };
    return j.ok === true ? { ok: true as const } : { ok: false as const, error: j.error || 'failed' };
  },
  top5: (date: string) => get<{ date: string; items?: string[]; details?: string; source?: string }>(`/api/top5/${date}`),
  putTop5: async (date: string, items: string[]) => {
    const res = await fetch(`/api/top5/${encodeURIComponent(date)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    });
    const j = (await res.json()) as { ok?: boolean; error?: string; items?: string[] };
    if (!res.ok) return { ok: false as const, error: j.error || `${res.status}` };
    return j.ok === true ? { ok: true as const, items: j.items || [] } : { ok: false as const, error: j.error || 'failed' };
  },
  inbox: (date: string) => get<{ date: string; content: string | null }>(`/api/inbox/${date}`),
  activity: (days?: number, limit?: number) => {
    const q = new URLSearchParams();
    if (days != null) q.set('days', String(days));
    if (limit != null) q.set('limit', String(limit));
    const qs = q.toString();
    return get<{ entries: ActivityEntry[] }>(`/api/activity${qs ? `?${qs}` : ''}`);
  },

  aiDigest: async (date?: string) => {
    const res = await fetch('/api/ai/digest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(date ? { date } : {}),
    });
    return res.json() as Promise<AiGenResult | { error: string }>;
  },
  aiDrucker: async (week: string) => {
    const res = await fetch('/api/ai/drucker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ week }),
    });
    return res.json() as Promise<AiGenResult | { error: string }>;
  },
  aiOkrReview: async (period: string) => {
    const res = await fetch('/api/ai/okr-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ period }),
    });
    return res.json() as Promise<AiGenResult | { error: string }>;
  },
  aiTop5: async (date: string) => {
    const res = await fetch('/api/ai/top5', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date }),
    });
    return res.json() as Promise<AiGenResult | { error: string }>;
  },

  actionFetch: async (date?: string) => {
    const res = await fetch('/api/actions/fetch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(date ? { date } : {}),
    });
    return res.json() as Promise<TmActionResult | { error: string }>;
  },
  actionWeekly: async (week?: string) => {
    const res = await fetch('/api/actions/weekly', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(week ? { week } : {}),
    });
    return res.json() as Promise<TmActionResult | { error: string }>;
  },
  actionOkrInit: async (opts?: { scope?: 'quarter' | 'year'; period?: string }) => {
    const res = await fetch('/api/actions/okr-init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(opts ?? {}),
    });
    return res.json() as Promise<TmActionResult | { error: string }>;
  },
};

export function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function tagsAsArray(t?: string | string[]): string[] {
  if (!t) return [];
  return Array.isArray(t) ? t : [t];
}
