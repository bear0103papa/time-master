import { useEffect, useState } from 'react';
import { api, todayStr, tagsAsArray, type LogEntry, type ActivityEntry } from '../lib/api';
import { localCalendarDayFromIso, formatLocalHm } from '../lib/calendar';
import { useLang } from '../i18n';

const TYPES = ['meeting', 'read', 'code', 'think', 'admin', 'break', 'other'];

function padTop5Slots(items: string[]): string[] {
  const a = items.slice(0, 5);
  while (a.length < 5) a.push('');
  return a;
}

export function Today() {
  const { t } = useLang();
  const date = todayStr();
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [fileActs, setFileActs] = useState<ActivityEntry[]>([]);
  const [top5Draft, setTop5Draft] = useState<string[]>(padTop5Slots([]));
  const [writeMode, setWriteMode] = useState(false);
  const [openrouter, setOpenrouter] = useState(false);
  const [hasInboxToday, setHasInboxToday] = useState(false);
  const [top5Busy, setTop5Busy] = useState(false);
  const [top5Hint, setTop5Hint] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [type, setType] = useState('other');
  const [tag, setTag] = useState('');

  async function load() {
    const [logs, top, h, act, inv] = await Promise.all([
      api.logsForDate(date),
      api.top5(date).catch(() => ({ items: [] as string[] })),
      api.health(),
      api.activity(3, 800).catch(() => ({ entries: [] as ActivityEntry[] })),
      api.inbox(date).catch(() => ({ content: null as string | null })),
    ]);
    setEntries(logs.entries);
    setTop5Draft(padTop5Slots(top.items || []));
    setWriteMode(h.write);
    setOpenrouter(h.openrouter);
    setHasInboxToday(Boolean(inv.content && inv.content.trim().length > 0));
    const todayActs = act.entries
      .filter((e) => e.source === 'file_change' && localCalendarDayFromIso(e.ts) === date)
      .sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
    setFileActs(todayActs);
  }

  useEffect(() => { load(); }, []);

  async function submit() {
    if (!note.trim()) return;
    await api.postLog({
      note: note.trim(),
      type,
      tag: tag.split(',').map((s) => s.trim()).filter(Boolean),
    });
    setNote(''); setTag('');
    load();
  }

  async function saveTop5() {
    setTop5Hint(null);
    setTop5Busy(true);
    try {
      const items = top5Draft.map((s) => s.trim()).filter(Boolean);
      const j = await api.putTop5(date, items);
      if (j.ok) {
        setTop5Hint(t.today.top5Saved);
        setTop5Draft(padTop5Slots(j.items));
      } else {
        setTop5Hint(j.error || t.today.top5SaveFail);
      }
    } catch {
      setTop5Hint(t.today.top5SaveFail);
    } finally {
      setTop5Busy(false);
    }
  }

  async function onAiTop5() {
    setTop5Hint(null);
    setTop5Busy(true);
    try {
      const j = await api.aiTop5(date);
      if (j && typeof j === 'object' && 'ok' in j && j.ok === true) {
        const top = await api.top5(date);
        setTop5Draft(padTop5Slots(top.items || []));
        setTop5Hint(t.today.top5Saved);
      } else {
        const err =
          j && typeof j === 'object' && 'error' in j
            ? String((j as { error: string }).error)
            : t.today.top5AiFail;
        setTop5Hint(err === 'no_input' ? t.today.top5AiNoInput : err === 'parse_failed' ? t.today.top5AiFail : err);
      }
    } catch {
      setTop5Hint(t.today.top5AiFail);
    } finally {
      setTop5Busy(false);
    }
  }

  const hasTop5Saved = top5Draft.some((s) => s.trim().length > 0);
  /** 允許儲存空清單以清除當日 Top 5 */
  const canSaveTop5 = writeMode;
  const canAiTop5 = writeMode && openrouter && (entries.length > 0 || hasInboxToday);

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2 space-y-6">
        <section className="bg-white border border-zinc-200 rounded-lg p-5">
          <h2 className="text-lg font-semibold mb-4">{t.today.heading} — <span className="font-mono text-sm text-zinc-500">{date}</span></h2>

          <div className="space-y-2 mb-4">
            <textarea
              className="w-full border border-zinc-300 rounded px-3 py-2 text-sm"
              rows={2}
              placeholder={t.today.note}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <div className="flex gap-2 items-center">
              <select className="border border-zinc-300 rounded px-2 py-1 text-sm" value={type} onChange={(e) => setType(e.target.value)}>
                {TYPES.map((tp) => <option key={tp} value={tp}>{tp}</option>)}
              </select>
              <input
                className="flex-1 border border-zinc-300 rounded px-2 py-1 text-sm"
                placeholder={t.today.tag}
                value={tag}
                onChange={(e) => setTag(e.target.value)}
              />
              <button
                disabled={!writeMode || !note.trim()}
                onClick={submit}
                className="px-4 py-1 rounded bg-zinc-900 text-white text-sm disabled:opacity-40"
              >
                {t.today.add}
              </button>
            </div>
            {!writeMode && <div className="text-xs text-amber-700">{t.today.readonlyHint}</div>}
          </div>

          {entries.length === 0 ? (
            <div className="text-sm text-zinc-500">{t.today.nothingYet}</div>
          ) : (
            <ul className="space-y-2">
              {entries.map((e, i) => (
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
        </section>

        <section className="bg-white border border-zinc-200 rounded-lg p-5">
          <h3 className="text-base font-semibold mb-1">{t.today.activityFileHeading}</h3>
          <p className="text-xs text-zinc-500 mb-3">{t.today.activityFileHint}</p>
          {fileActs.length === 0 ? (
            <div className="text-sm text-zinc-500">{t.today.activityFileEmpty}</div>
          ) : (
            <ul className="space-y-2">
              {fileActs.map((e) => (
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

      <aside className="space-y-6">
        <section className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
          <h3 className="font-semibold">{t.today.top5Today}</h3>
          {!hasTop5Saved && (
            <p className="text-xs text-zinc-500 leading-relaxed">{t.today.top5Empty}</p>
          )}
          <div className="space-y-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex gap-2 items-center">
                <span className="text-xs text-zinc-500 w-5 shrink-0 font-mono">{i + 1}</span>
                <input
                  type="text"
                  className="flex-1 border border-zinc-300 rounded px-2 py-1.5 text-sm"
                  value={top5Draft[i]}
                  onChange={(e) => {
                    const next = [...top5Draft];
                    next[i] = e.target.value;
                    setTop5Draft(next);
                  }}
                  placeholder="…"
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <button
              type="button"
              disabled={!canSaveTop5 || top5Busy}
              onClick={saveTop5}
              className="px-3 py-1 rounded bg-zinc-800 text-white text-sm disabled:opacity-40"
            >
              {top5Busy ? t.inbox.aiRunning : t.today.top5Save}
            </button>
            <button
              type="button"
              disabled={!canAiTop5 || top5Busy}
              onClick={onAiTop5}
              className="px-3 py-1 rounded bg-sky-700 text-white text-sm disabled:opacity-40"
            >
              {top5Busy ? t.inbox.aiRunning : t.today.top5Ai}
            </button>
          </div>
          {!writeMode && <div className="text-xs text-amber-700">{t.today.readonlyHint}</div>}
          {writeMode && !openrouter && <div className="text-xs text-amber-700">{t.ai.needOpenRouter}</div>}
          {writeMode && openrouter && !canAiTop5 && (
            <div className="text-xs text-amber-700">{t.today.top5AiNeedContext}</div>
          )}
          {top5Hint && <div className="text-xs text-zinc-600">{top5Hint}</div>}
        </section>
      </aside>
    </div>
  );
}
