import { NavLink, Route, Routes, Navigate } from 'react-router-dom';
import { useLang } from './i18n';
import { Today } from './pages/Today';
import { History } from './pages/History';
import { Week } from './pages/Week';
import { OKR } from './pages/OKR';
import { Inbox } from './pages/Inbox';

export function App() {
  const { lang, setLang, t } = useLang();
  const linkBase = 'px-3 py-2 rounded-md text-sm font-medium';
  const linkActive = 'bg-zinc-900 text-white';
  const linkIdle = 'text-zinc-700 hover:bg-zinc-200';

  return (
    <div className="min-h-full flex flex-col">
      <header className="border-b border-zinc-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="font-mono text-lg font-bold">{t.appName}</span>
            <nav className="flex gap-1">
              {[
                ['/today', t.nav.today],
                ['/history', t.nav.history],
                ['/week', t.nav.week],
                ['/okr', t.nav.okr],
                ['/inbox', t.nav.inbox],
              ].map(([to, label]) => (
                <NavLink
                  key={to as string}
                  to={to as string}
                  className={({ isActive }) => `${linkBase} ${isActive ? linkActive : linkIdle}`}
                >
                  {label as string}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="text-xs">
            <button
              onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}
              className="px-2 py-1 rounded border border-zinc-300 hover:bg-zinc-100"
            >
              {lang === 'en' ? '中文' : 'EN'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<Navigate to="/today" replace />} />
          <Route path="/today" element={<Today />} />
          <Route path="/history" element={<History />} />
          <Route path="/week" element={<Week />} />
          <Route path="/okr" element={<OKR />} />
          <Route path="/inbox" element={<Inbox />} />
        </Routes>
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-2 text-xs text-zinc-500">
          time-master · plain-text personal OS · MIT
        </div>
      </footer>
    </div>
  );
}
