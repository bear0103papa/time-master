import { useEffect, useMemo, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { api, tagsAsArray, type LogEntry } from '../lib/api';
import { useLang } from '../i18n';

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b', '#14b8a6'];

function isoWeekLabelFromDate(d: Date): string {
  const t = new Date(d.valueOf());
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const w = Math.ceil(((+t - +yearStart) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(w).padStart(2, '0')}`;
}

function weekDateRange(weekLabel: string): [string, string] {
  const m = weekLabel.match(/^(\d{4})-W(\d{2})$/);
  if (!m) return ['', ''];
  const [y, w] = [parseInt(m[1], 10), parseInt(m[2], 10)];
  // Approx: Monday of ISO week w
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const dow = jan4.getUTCDay() || 7;
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - dow + 1 + (w - 1) * 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return [monday.toISOString().slice(0, 10), sunday.toISOString().slice(0, 10)];
}

export function Week() {
  const { t } = useLang();
  const [weeks, setWeeks] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [report, setReport] = useState<string | null>(null);
  const [drucker, setDrucker] = useState<string | null>(null);
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [write, setWrite] = useState(false);
  const [openrouter, setOpenrouter] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiHint, setAiHint] = useState<string | null>(null);
  const [weeklyBusy, setWeeklyBusy] = useState(false);
  const [weeklyHint, setWeeklyHint] = useState<string | null>(null);

  useEffect(() => {
    api.reports().then((r) => {
      setWeeks(r.weeks);
      const initial = r.weeks[r.weeks.length - 1] || isoWeekLabelFromDate(new Date());
      setSelected(initial);
    });
    api.health().then((h) => {
      setWrite(h.write);
      setOpenrouter(h.openrouter);
    });
  }, []);

  useEffect(() => {
    if (!selected) return;
    api.report(selected).then((r) => {
      setReport(r.report);
      setDrucker(r.drucker);
    });
    const [from, to] = weekDateRange(selected);
    api.logs(from, to).then((r) => setEntries(r.entries));
  }, [selected]);

  async function onWeeklyRun() {
    if (!selected) return;
    setWeeklyHint(null);
    setWeeklyBusy(true);
    try {
      const j = await api.actionWeekly(selected);
      if (j && typeof j === 'object' && 'ok' in j && j.ok === true) {
        setWeeklyHint(t.week.weeklyDone);
        const [list, r, lr] = await Promise.all([
          api.reports(),
          api.report(selected),
          api.logs(...weekDateRange(selected)),
        ]);
        setWeeks(list.weeks);
        setReport(r.report);
        setEntries(lr.entries);
      } else {
        const err =
          j && typeof j === 'object' && 'error' in j
            ? String((j as { error: string }).error)
            : t.week.weeklyFail;
        setWeeklyHint(err);
      }
    } catch {
      setWeeklyHint(t.week.weeklyFail);
    } finally {
      setWeeklyBusy(false);
    }
  }

  async function onDruckerAi() {
    if (!selected) return;
    setAiHint(null);
    setAiBusy(true);
    try {
      const j = await api.aiDrucker(selected);
      if (j && typeof j === 'object' && 'ok' in j && j.ok === true) {
        const r = await api.report(selected);
        setDrucker(r.drucker);
        setAiHint((j as { model?: string }).model ? `model: ${(j as { model: string }).model}` : '');
      } else {
        const err =
          j && typeof j === 'object' && 'error' in j
            ? String((j as { error: string }).error)
            : 'failed';
        setAiHint(err === 'no_report' ? t.ai.needReport : err);
      }
    } catch {
      setAiHint('failed');
    } finally {
      setAiBusy(false);
    }
  }

  const canDruckerAi = write && openrouter && Boolean(report) && Boolean(selected);
  const canWeeklyRun = write && Boolean(selected);

  const pieData = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of entries) m[e.type] = (m[e.type] || 0) + 1;
    return Object.entries(m).map(([type, count]) => ({ type, count }));
  }, [entries]);

  const barData = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of entries) for (const tg of tagsAsArray(e.tag)) m[tg] = (m[tg] || 0) + 1;
    return Object.entries(m)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);
  }, [entries]);

  return (
    <div className="space-y-6">
      <div className="flex items-end gap-3">
        <h2 className="text-xl font-semibold">{t.week.heading}</h2>
        <select className="border border-zinc-300 rounded px-2 py-1 text-sm" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {weeks.length === 0 && <option value="">—</option>}
          {weeks.map((w) => <option key={w} value={w}>{w}</option>)}
        </select>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="bg-white border border-zinc-200 rounded-lg p-5">
          <h3 className="font-semibold mb-3">{t.week.timeSplit}</h3>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pieData} dataKey="count" nameKey="type" outerRadius={90} label>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white border border-zinc-200 rounded-lg p-5">
          <h3 className="font-semibold mb-3">{t.week.tagBar}</h3>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={barData}>
                <XAxis dataKey="tag" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0ea5e9" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="bg-white border border-zinc-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="font-semibold">Weekly Report ({selected})</h3>
          <button
            type="button"
            disabled={!canWeeklyRun || weeklyBusy}
            onClick={onWeeklyRun}
            className="px-3 py-1 rounded bg-zinc-800 text-white text-sm disabled:opacity-40"
          >
            {weeklyBusy ? t.inbox.aiRunning : t.week.runWeekly}
          </button>
        </div>
        {weeklyHint && <div className="text-xs text-zinc-600 mb-2">{weeklyHint}</div>}
        {report ? (
          <pre className="whitespace-pre-wrap font-mono text-xs leading-5 max-h-[480px] overflow-auto">{report}</pre>
        ) : (
          <div className="text-sm text-zinc-500">{t.week.noReport}</div>
        )}
      </section>

      <section className="bg-white border border-zinc-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="font-semibold">{t.week.drucker}</h3>
          <button
            type="button"
            disabled={!canDruckerAi || aiBusy}
            onClick={onDruckerAi}
            className="px-3 py-1 rounded bg-sky-700 text-white text-sm disabled:opacity-40"
          >
            {aiBusy ? t.inbox.aiRunning : t.ai.drucker}
          </button>
        </div>
        {!write && <div className="text-xs text-amber-700 mb-2">{t.ai.needWrite}</div>}
        {write && !openrouter && <div className="text-xs text-amber-700 mb-2">{t.ai.needOpenRouter}</div>}
        {write && openrouter && !report && <div className="text-xs text-amber-700 mb-2">{t.ai.druckerNeedWeekly}</div>}
        {aiHint && <div className="text-xs text-zinc-600 mb-2">{aiHint}</div>}
        {drucker ? (
          <pre className="whitespace-pre-wrap font-mono text-xs leading-5 max-h-[480px] overflow-auto">{drucker}</pre>
        ) : (
          <div className="text-sm text-zinc-500">{t.week.noDrucker}</div>
        )}
      </section>
    </div>
  );
}
