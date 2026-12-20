/**
 * Languages (listed in src/content/languages.json), one address scheme: English at /services, every other language under its code (/fr/services, /ar/services...).
 * Texts live in src/content/i18n/<code>.json. English is always loaded; another language is loaded
 * the first time it is needed (in the browser) so visitors only download their own language.
 */
import { createContext, useContext, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import en from '../content/i18n/en.json';
import { tag, tagDeep, useEditVersion } from '../editor/flag';

import languages from '../content/languages.json';

/** The languages offered on the site. Edit src/content/languages.json (or "Languages" in the editor) to add one;
 *  the translation robot (scripts/translate-sync.mjs) then writes src/content/i18n/<code>.json from the English. */
export const LANGS = languages.languages as { code: string; name: string; dir: 'ltr' | 'rtl'; welcome: string; locale: string; mt?: string }[];
export type Lang = string;
export const CODES = LANGS.map((l) => l.code) as Lang[];
export const langInfo = (c: Lang) => LANGS.find((l) => l.code === c)!;

type Dict = Record<string, unknown>;
const loaders = import.meta.glob<{ default: Dict }>('../content/i18n/*.json');
const cache: Partial<Record<Lang, Dict>> = { en: en as Dict };

export async function loadLang(l: Lang): Promise<void> {
  if (cache[l]) return;
  const load = loaders[`../content/i18n/${l}.json`];
  cache[l] = load ? (await load()).default : {};
}
/** The loaded language files (the visual editor edits them in place). */
export const dicts = cache;
/** Build time: make every language available synchronously. */
export function preloadAll(all: Partial<Record<Lang, Dict>>) { Object.assign(cache, all); }

export const langOf = (pathname: string): Lang => {
  const seg = pathname.split('/')[1] as Lang;
  return seg && seg !== 'en' && CODES.includes(seg) ? seg : 'en';
};
export const basePath = (pathname: string): string => {
  const p = pathname.replace(/\/+$/, '') || '/';
  const l = langOf(p);
  if (l === 'en') return p;
  const rest = p.slice(l.length + 1);
  return rest || '/';
};
export const localize = (path: string, l: Lang) => (l === 'en' ? path : path === '/' ? `/${l}` : `/${l}${path}`);

const get = (d: Dict | undefined, key: string): unknown => key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Dict)[k] : undefined), d);

const Ctx = createContext(0);
export function I18nProvider({ children }: { children: ReactNode }) {
  const [v] = useState(0);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export function useLang() {
  useContext(Ctx);
  useEditVersion(); // editor: re-render texts after each change (never changes on the public site)
  const { pathname } = useLocation();
  const lang = langOf(pathname);
  const info = langInfo(lang);
  const dict = cache[lang];
  /** Text for a key, falling back to English when a translation is missing. */
  const t = (key: string, vars?: Record<string, string | number>): string => {
    let s = get(dict, key);
    if (typeof s !== 'string' || !s) s = get(cache.en, key);
    let out = typeof s === 'string' ? s : '';
    if (vars) for (const [k, val] of Object.entries(vars)) out = out.replace(`{${k}}`, String(val));
    return tag(out, key);
  };
  /** Any value (list, object) for a key, falling back to English. */
  const tv = <T,>(key: string): T => tagDeep((get(dict, key) ?? get(cache.en, key)) as T, key);
  return { lang, dir: info.dir, info, t, tv, to: (p: string) => localize(p, lang), base: basePath(pathname), isRtl: info.dir === 'rtl' };
}

/** Go to the same page in another language (loads its texts first, so the switch is seamless). */
export function useSwitchLang() {
  const navigate = useNavigate();
  const { base } = useLang();
  const { search, hash } = useLocation();
  return async (l: Lang) => {
    try { localStorage.setItem('wori-lang', l); } catch { /* private mode */ }
    await loadLang(l);
    navigate(localize(base, l) + search + hash);
  };
}
