/**
 * The tiny part of the visual editor that ships with the public site: a switch that is OFF for visitors.
 * When an editor is signed in (editor build only), it turns on and:
 *   - every text from the language files carries an invisible tag naming its key, so a click on any text
 *     on the page knows exactly what to edit;
 *   - photos show a "change photo" button and new uploads are previewed before publishing.
 */
import { useSyncExternalStore } from 'react';

export const edit = {
  active: false,
  /** Photos chosen in the editor but not yet published: site path -> preview (data: URL). */
  previews: {} as Record<string, string>,
  /** Set by the editor UI. */
  onPhoto: null as null | ((src: string, el: HTMLElement) => void),
  /** Section tools: move up/down, remove, add (page key, index). */
  onSection: null as null | ((page: string, index: number, action: 'up' | 'down' | 'remove' | 'photos' | 'link') => void),
  onAddSection: null as null | ((page: string) => void),
  onReport: null as null | ((id: string, action: 'pdf' | 'remove') => void),
  /** Opens an editor window by name (e.g. 'slides' for the home banner photos). */
  onOpen: null as null | ((name: string) => void),
};

let version = 0;
const listeners = new Set<() => void>();
/** Re-render the whole site after an edit. */
export function bump() { version++; listeners.forEach((l) => l()); }
export function useEditVersion() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => version, () => 0);
}

// ---- invisible key tags (zero-width characters) ----
const Z0 = '\u200b', Z1 = '\u200c', START = '\u2060', END = '\u2063';
const enc = new TextEncoder(), dec = new TextDecoder();

export function tag(text: string, key: string): string {
  if (!edit.active || !text) return text;
  let bits = '';
  for (const b of enc.encode(key)) bits += b.toString(2).padStart(8, '0');
  return text + START + bits.replace(/0/g, Z0).replace(/1/g, Z1) + END;
}

/** All keys tagged inside a piece of text, in order. */
export function keysIn(text: string): string[] {
  const out: string[] = [];
  const re = new RegExp(`${START}([${Z0}${Z1}]+)${END}`, 'g');
  for (const m of text.matchAll(re)) {
    const bits = m[1].replace(new RegExp(Z0, 'g'), '0').replace(new RegExp(Z1, 'g'), '1');
    const bytes = new Uint8Array(bits.length / 8);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
    out.push(dec.decode(bytes));
  }
  return out;
}

/** Text without the tags (for comparisons, e.g. a URL that went through t()). */
export const untag = (s: string) => s.replace(new RegExp(`${START}[${Z0}${Z1}]*${END}`, 'g'), '');

/** Tag every text inside a list/object read with tv() (addresses and codes stay untouched). */
export function tagDeep<T>(v: T, key: string): T {
  if (!edit.active) return v;
  if (typeof v === 'string') return (/^(https?:|mailto:|tel:|\/|#)/.test(v) ? v : tag(v, key)) as T;
  if (Array.isArray(v)) return v.map((x, i) => tagDeep(x, `${key}.${i}`)) as T;
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, ['u', 'url', 'href', 'icon', 'type', 'id'].includes(k) ? x : tagDeep(x, `${key}.${k}`)])) as T;
  }
  return v;
}
