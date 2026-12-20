/**
 * Where the site lives: "" on its own domain (darwadaiorganization.ca), "/Dar_Wadai_Organization" on the GitHub Pages
 * preview (built with BASE_PATH=/Dar_Wadai_Organization/). Every local address (/media/..., /about) gets this prefix.
 */
export const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');
export const withBase = (p: string): string => (BASE && p.startsWith('/') && !p.startsWith('//') && !p.startsWith(BASE + '/') ? BASE + p : p);
/** The same data with every local address prefixed (only does work on the preview). */
export function deepBase<T>(v: T): T {
  if (!BASE) return v;
  if (typeof v === 'string') return withBase(v) as T;
  if (Array.isArray(v)) return v.map(deepBase) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepBase(x)])) as T;
  return v;
}
