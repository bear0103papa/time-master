import { useEffect, useState } from 'react';
import { api, todayStr } from '../lib/api';
import { useLang } from '../i18n';

export function Inbox() {
  const { t } = useLang();
  const [date, setDate] = useState(todayStr());
  const [content, setContent] = useState<string | null>(null);
  const [write, setWrite] = useState(false);
  const [openrouter, setOpenrouter] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiHint, setAiHint] = useState<string | null>(null);
  const [fetchBusy, setFetchBusy] = useState(false);
  const [fetchHint, setFetchHint] = useState<string | null>(null);

  async function loadInbox() {
    const [r, h] = await Promise.all([api.inbox(date), api.health()]);
    setContent(r.content);
    setWrite(h.write);
    setOpenrouter(h.openrouter);
  }

  useEffect(() => {
    loadInbox();
  }, [date]);

  async function onFetch() {
    setFetchHint(null);
    setFetchBusy(true);
    try {
      const j = await api.actionFetch(date);
      if (j && typeof j === 'object' && 'ok' in j && j.ok === true) {
        setFetchHint(t.inbox.fetchDone);
        await loadInbox();
      } else {
        const err =
          j && typeof j === 'object' && 'error' in j
            ? String((j as { error: string }).error)
            : t.inbox.fetchFail;
        setFetchHint(err);
      }
    } catch {
      setFetchHint(t.inbox.fetchFail);
    } finally {
      setFetchBusy(false);
    }
  }

  async function onDigest() {
    setAiHint(null);
    setAiBusy(true);
    try {
      const j = await api.aiDigest(date);
      if (j && typeof j === 'object' && 'ok' in j && j.ok === true) {
        setAiHint(t.inbox.aiDone);
        await loadInbox();
      } else {
        const err =
          j && typeof j === 'object' && 'error' in j
            ? String((j as { error: string }).error)
            : t.inbox.aiErr;
        setAiHint(err);
      }
    } catch {
      setAiHint(t.inbox.aiErr);
    } finally {
      setAiBusy(false);
    }
  }

  const canAi = write && openrouter && Boolean(content);
  const canFetch = write;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <h2 className="text-xl font-semibold">{t.inbox.heading}</h2>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="border border-zinc-300 rounded px-2 py-1 text-sm"
        />
        <button
          type="button"
          disabled={!canFetch || fetchBusy}
          onClick={onFetch}
          className="px-3 py-1 rounded bg-zinc-800 text-white text-sm disabled:opacity-40"
        >
          {fetchBusy ? t.inbox.aiRunning : t.inbox.fetchRun}
        </button>
        <button
          type="button"
          disabled={!canAi || aiBusy}
          onClick={onDigest}
          className="px-3 py-1 rounded bg-sky-700 text-white text-sm disabled:opacity-40"
        >
          {aiBusy ? t.inbox.aiRunning : t.inbox.aiDigest}
        </button>
      </div>
      {!write && <div className="text-xs text-amber-700">{t.ai.needWrite}</div>}
      {write && !openrouter && <div className="text-xs text-amber-700">{t.ai.needOpenRouter}</div>}
      {write && openrouter && !content && <div className="text-xs text-amber-700">{t.ai.digestNeedInbox}</div>}
      {fetchHint && <div className="text-xs text-zinc-600">{fetchHint}</div>}
      {aiHint && <div className="text-xs text-zinc-600">{aiHint}</div>}

      <section className="bg-white border border-zinc-200 rounded-lg p-5">
        {content ? (
          <pre className="whitespace-pre-wrap font-mono text-xs leading-5 max-h-[720px] overflow-auto">{content}</pre>
        ) : (
          <div className="text-sm text-zinc-500">{t.inbox.noFile}</div>
        )}
      </section>
    </div>
  );
}
