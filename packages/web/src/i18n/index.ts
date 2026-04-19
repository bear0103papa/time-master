import { useEffect, useState, useCallback } from 'react';
import { en } from './en';
import { zh } from './zh';

export type Lang = 'en' | 'zh';
export type Dict = typeof en;

const DICT: Record<Lang, Dict> = { en, zh };

export function useLang() {
  const [lang, setLangState] = useState<Lang>(() => {
    const ls = (typeof localStorage !== 'undefined' && localStorage.getItem('tm.lang')) as Lang | null;
    return ls === 'zh' ? 'zh' : 'en';
  });

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('tm.lang', l); } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return { lang, setLang, t: DICT[lang] };
}
