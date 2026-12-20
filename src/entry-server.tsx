/** Build-time only: renders one address to HTML for scripts/prerender.mjs. */
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import Root from './Root';
import { preloadAll, LANGS, langInfo, localize } from './lib/i18n';
import { PAGES, titleOf, descOf, site, isHidden } from './lib/content';
import { BASE } from './lib/base';

const all = import.meta.glob<Record<string, unknown>>('./content/i18n/*.json', { eager: true, import: 'default' });
preloadAll(Object.fromEntries(Object.entries(all).map(([k, v]) => [k.match(/(\w+)\.json$/)![1], v])));

export function render(url: string): string {
  return renderToString(<StrictMode><StaticRouter basename={BASE || undefined} location={BASE + url}><Root /></StaticRouter></StrictMode>);
}
/** Text lookup for the head of each page (same fallbacks as the site). */
export function tFor(lang: string) {
  const get = (d: unknown, key: string) => key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), d);
  const d = all[`./content/i18n/${lang}.json`]; const en = all['./content/i18n/en.json'];
  return (key: string) => { const v = get(d, key); const e = get(en, key); return typeof v === 'string' && v ? v : typeof e === 'string' ? e : ''; };
}
export { PAGES, titleOf, descOf, site, LANGS, langInfo, localize, BASE, isHidden };
