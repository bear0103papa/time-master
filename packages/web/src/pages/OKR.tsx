import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useLang } from '../i18n';

export function OKR() {
  const { t } = useLang();
  const [periods, setPeriods] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [content, setContent] = useState<string | null>(null);
  const [write, setWrite] = useState(false);
  const [openrouter, setOpenrouter] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiHint, setAiHint] = useState<string | null>(null);
  const [initBusy, setInitBusy] = useState(false);
  const [initHint, setInitHint] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveHint, setSaveHint] = useState<string | null>(null);

  async function loadPeriods() {
    const r = await api.okrList();
    setPeriods(r.periods);
    setSelected((prev) => {
      if (prev && r.periods.includes(prev)) return prev;
      return r.periods[r.periods.length - 1] || '';
    });
  }

  useEffect(() => {
    loadPeriods();
    api.health().then((h) => {
      setWrite(h.write);
      setOpenrouter(h.openrouter);
    });
  }, []);

  useEffect(() => {
    if (!selected) return;
    setEditing(false);
    setSaveHint(null);
    api.okr(selected).then((r) => setContent(r.content));
  }, [selected]);

  async function onOkrInit(scope: 'quarter' | 'year') {
    setEditing(false);
    setInitHint(null);
    setInitBusy(true);
    try {
      const j = await api.actionOkrInit({ scope });
      if (j && typeof j === 'object' && 'ok' in j && j.ok === true) {
        setInitHint(t.okr.initDone);
        await loadPeriods();
      } else {
        const err =
          j && typeof j === 'object' && 'error' in j
            ? String((j as { error: string }).error)
            : t.okr.initFail;
        setInitHint(err);
      }
    } catch {
      setInitHint(t.okr.initFail);
    } finally {
      setInitBusy(false);
    }
  }

  async function onOkrInitSelected() {
    if (!selected || !/^(\d{4})-(Q[1-4]|Y)$/.test(selected)) return;
    const scope = /-Q[1-4]$/.test(selected) ? 'quarter' : 'year';
    setEditing(false);
    setInitHint(null);
    setInitBusy(true);
    try {
      const j = await api.actionOkrInit({ scope, period: selected });
      if (j && typeof j === 'object' && 'ok' in j && j.ok === true) {
        setInitHint(t.okr.initDone);
        await loadPeriods();
        const r = await api.okr(selected);
        setContent(r.content);
      } else {
        const err =
          j && typeof j === 'object' && 'error' in j
            ? String((j as { error: string }).error)
            : t.okr.initFail;
        setInitHint(err);
      }
    } catch {
      setInitHint(t.okr.initFail);
    } finally {
      setInitBusy(false);
    }
  }

  async function onOkrReview() {
    if (!selected) return;
    setEditing(false);
    setAiHint(null);
    setAiBusy(true);
    try {
      const j = await api.aiOkrReview(selected);
      if (j && typeof j === 'object' && 'ok' in j && j.ok === true) {
        const r = await api.okr(selected);
        setContent(r.content);
        setAiHint((j as { model?: string }).model ? `model: ${(j as { model: string }).model}` : '');
      } else {
        const err =
          j && typeof j === 'object' && 'error' in j
            ? String((j as { error: string }).error)
            : 'failed';
        setAiHint(err === 'no_okr' ? t.ai.needOkr : err);
      }
    } catch {
      setAiHint('failed');
    } finally {
      setAiBusy(false);
    }
  }

  const canOkrAi = write && openrouter && Boolean(selected) && Boolean(content);
  const canInitPick = write && Boolean(selected) && !content;
  const canInitQuarter = write;
  const canEditOkr = write && Boolean(selected) && Boolean(content);
  const editorClass =
    'w-full min-h-[480px] max-h-[640px] overflow-auto font-mono text-xs leading-5 border border-zinc-200 rounded px-3 py-2 bg-white';

  async function onSaveOkr() {
    if (!selected || !content) return;
    setSaveHint(null);
    setSaveBusy(true);
    try {
      const r = await api.putOkr(selected, draft);
      if (r.ok) {
        setContent(draft);
        setEditing(false);
        setSaveHint(t.okr.saved);
      } else {
        setSaveHint(r.error === 'read-only: enable TM_WEB_WRITE=1 or `tm web --write`' ? t.ai.needWrite : t.okr.saveFail);
      }
    } catch {
      setSaveHint(t.okr.saveFail);
    } finally {
      setSaveBusy(false);
    }
  }

  function startEdit() {
    if (content == null) return;
    setDraft(content);
    setEditing(true);
    setSaveHint(null);
  }

  function cancelEdit() {
    setEditing(false);
    setSaveHint(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <h2 className="text-xl font-semibold">{t.okr.heading}</h2>
        <select className="border border-zinc-300 rounded px-2 py-1 text-sm" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {periods.length === 0 && <option value="">—</option>}
          {periods.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <button
          type="button"
          disabled={!canInitQuarter || initBusy}
          onClick={() => onOkrInit('quarter')}
          className="px-3 py-1 rounded bg-zinc-800 text-white text-sm disabled:opacity-40"
        >
          {initBusy ? t.inbox.aiRunning : t.okr.initQuarter}
        </button>
        <button
          type="button"
          disabled={!canInitQuarter || initBusy}
          onClick={() => onOkrInit('year')}
          className="px-3 py-1 rounded bg-zinc-700 text-white text-sm disabled:opacity-40"
        >
          {initBusy ? t.inbox.aiRunning : t.okr.initYear}
        </button>
        {canInitPick && (
          <button
            type="button"
            disabled={initBusy}
            onClick={onOkrInitSelected}
            className="px-3 py-1 rounded bg-zinc-600 text-white text-sm disabled:opacity-40"
          >
            {initBusy ? t.inbox.aiRunning : t.okr.initPeriod}
          </button>
        )}
        <button
          type="button"
          disabled={!canOkrAi || aiBusy}
          onClick={onOkrReview}
          className="px-3 py-1 rounded bg-sky-700 text-white text-sm disabled:opacity-40"
        >
          {aiBusy ? t.inbox.aiRunning : t.ai.okrReview}
        </button>
      </div>
      {!write && <div className="text-xs text-amber-700">{t.ai.needWrite}</div>}
      {write && !openrouter && <div className="text-xs text-amber-700">{t.ai.needOpenRouter}</div>}
      {write && openrouter && !canOkrAi && (
        <div className="text-xs text-amber-700">{t.ai.okrReviewNeedFile}</div>
      )}
      {initHint && <div className="text-xs text-zinc-600">{initHint}</div>}
      {aiHint && <div className="text-xs text-zinc-600">{aiHint}</div>}
      {saveHint && <div className="text-xs text-zinc-600">{saveHint}</div>}

      <section className="bg-white border border-zinc-200 rounded-lg p-5 space-y-3">
        {content && canEditOkr && !editing && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={startEdit}
              className="px-3 py-1 rounded border border-zinc-300 text-sm hover:bg-zinc-50"
            >
              {t.okr.edit}
            </button>
          </div>
        )}
        {content && editing ? (
          <>
            <textarea
              className={editorClass}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              spellCheck={false}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saveBusy}
                onClick={onSaveOkr}
                className="px-3 py-1 rounded bg-zinc-800 text-white text-sm disabled:opacity-40"
              >
                {saveBusy ? t.inbox.aiRunning : t.okr.save}
              </button>
              <button
                type="button"
                disabled={saveBusy}
                onClick={cancelEdit}
                className="px-3 py-1 rounded border border-zinc-300 text-sm disabled:opacity-40"
              >
                {t.okr.cancel}
              </button>
            </div>
          </>
        ) : content ? (
          <pre className="whitespace-pre-wrap font-mono text-xs leading-5 max-h-[640px] overflow-auto">{content}</pre>
        ) : (
          <div className="text-sm text-zinc-500">{t.okr.none}</div>
        )}
      </section>
    </div>
  );
}
