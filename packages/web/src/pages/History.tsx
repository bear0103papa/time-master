import { useEffect, useMemo, useState } from 'react';
import { api, todayStr, tagsAsArray, type LogEntry, type ActivityEntry } from '../lib/api';
import { localCalendarDayFromIso, formatLocalHm } from '../lib/calendar';
import { useLang } from '../i18n';

function dateRange(daysBack: number) {
  const out: string[] = [];
  const today = new Date();
  for (let i = daysBack - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

function intensityClass(count: number): string {
  if (count === 0) return 'bg-zinc-100';
  if (count < 3) return 'bg-emerald-200';
  if (count < 6) return 'bg-emerald-400';
  if (count < 10) return 'bg-emerald-600';
  return 'bg-emerald-800';
}

export function History() {
  const { t } = useLang();
  const [allEntries, setAllEntries] = useState<LogEntry[]>([]);
  const [activityEntries, setActivityEntries] = useState<ActivityEntry[]>([]);
  const [selected, setSelected] = useState(todayStr());
  const [filterType, setFilterType] = useState('');
  const [filterTag, setFilterTag] = useState('');

  useEffect(() => {
    api.logs().then((r) => setAllEntries(r.entries)).catch(() => {});
    api.activity(120, 8000).then((r) => setActivityEntries(r.entries)).catch(() => {});
  }, []);

  const days = useMemo(() => dateRange(91), []);
  const fileCountsByDate = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of activityEntries) {
      if (e.source !== 'file_change') continue;
      const d = localCalendarDayFromIso(e.ts);
      m[d] = (m[d] || 0) + 1;
    }
    return m;
  }, [activityEntries]);

  const countsByDate = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of allEntries) m[e.date] = (m[e.date] || 0) + 1;
    for (const [d, c] of Object.entries(fileCountsByDate)) {
      m[d] = (m[d] || 0) + c;
    }
    return m;
  }, [allEntries, fileCountsByDate]);

  const dayEntries = useMemo(
    () =>
      allEntries
        .filter((e) => e.date === selected)
        .filter((e) => !filterType || e.type === filterType)
        .filter((e) => !filterTag || tagsAsArray(e.tag).includes(filterTag)),
    [allEntries, selected, filterType, filterTag],
  );

  const allTypes = useMemo(() => Array.from(new Set(allEntries.map((e) => e.type))).sort(), [allEntries]);
  const allTags = useMemo(() => {
    const s = new Set<string>();
    for (const e of allEntries) for (const tg of tagsAsArray(e.tag)) s.add(tg);
    return [...s].sort();
  }, [allEntries]);

  const fileActsForSelected = useMemo(
    () =>
      activityEntries
        .filter((e) => e.source === 'file_change' && localCalendarDayFromIso(e.ts) === selected)
        .sort((a, b) => String(b.ts).localeCompare(String(a.ts))),
    [activityEntries, selected],
  );

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">{t.history.heading}</h2>

      <section className="bg-white border border-zinc-200 rounded-lg p-5">
        <div className="text-xs text-zinc-500 mb-3">{t.history.legend}</div>
        <div className="grid grid-cols-13 gap-1" style={{ gridTemplateColumns: 'repeat(13, minmax(0, 1fr))' }}>
          {/* Render last ~91 days as a grid of weeks (7 rows). */}
          {Array.from({ length: 13 }).map((_, col) => (
            <div key={col} className="space-y-1">
              {Array.from({ length: 7 }).map((_, row) => {
                const idx = col * 7 + row;
                const date = days[idx];
                if (!date) return <div key={row} className="w-4 h-4" />;
                const c = countsByDate[date] || 0;
                return (
                  <button
                    key={date}
                    title={`${date} — ${c}`}
                    onClick={() => setSelected(date)}
                    className={`w-4 h-4 rounded-sm ${intensityClass(c)} ${selected === date ? 'ring-2 ring-zinc-900' : ''}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-zinc-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <label className="text-sm">{t.history.pickDate}:</label>
          <input
            type="date"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="border border-zinc-300 rounded px-2 py-1 text-sm"
          />
          <select className="border border-zinc-300 rounded px-2 py-1 text-sm" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="">type: all</option>
            {allTypes.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="border border-zinc-300 rounded px-2 py-1 text-sm" value={filterTag} onChange={(e) => setFilterTag(e.target.value)}>
            <option value="">tag: all</option>
            {allTags.map((t) => <option key={t} value={t}>#{t}</option>)}
          </select>
        </div>

        <h3 className="font-semibold mb-2">{t.history.entries} — <span className="font-mono text-sm text-zinc-500">{selected}</span></h3>

        <h4 className="text-sm font-medium text-zinc-700 mb-2">{t.history.manualHeading}</h4>
        {dayEntries.length === 0 ? (
          <div className="text-sm text-zinc-500 mb-6">{t.history.manualEmpty}</div>
        ) : (
          <ul className="space-y-2 mb-6">
            {dayEntries.map((e, i) => (
              <li key={i} className="flex gap-3 text-sm border-b border-zinc-100 pb-2">
                <span className="font-mono text-zinc-500 w-12">{String(e.ts).slice(11, 16)}</span>
                <span className="px-2 py-0.5 rounded bg-zinc-100 text-xs uppercase tracking-wide">{e.type}</span>
                <span className="flex-1">
                  {e.note}
                  {tagsAsArray(e.tag).map((tg) => (
                    <span key={tg} className="ml-2 text-xs text-blue-700">#{tg}</span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}

        <h4 className="text-sm font-medium text-zinc-700 mb-1">{t.history.fileActivityHeading}</h4>
        <p className="text-xs text-zinc-500 mb-2">{t.history.fileActivityHint}</p>
        {fileActsForSelected.length === 0 ? (
          <div className="text-sm text-zinc-500">{t.history.fileActivityEmpty}</div>
        ) : (
          <ul className="space-y-2">
            {fileActsForSelected.map((e) => (
              <li key={e.id ?? `${e.ts}-${e.payload?.path}`} className="flex gap-3 text-sm border-b border-zinc-100 pb-2">
                <span className="font-mono text-zinc-500 w-14 shrink-0">{formatLocalHm(e.ts)}</span>
                <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 text-xs shrink-0">file</span>
                <span className="flex-1 font-mono text-xs text-zinc-800 break-all">{e.summary}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
